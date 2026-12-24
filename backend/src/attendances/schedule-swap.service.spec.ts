import { Logger } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { TEMPLATE_DEFINITIONS, type TemplateKey } from '../notifications/message-template-defaults';
import { AbsentAssignment, ScheduleSwapService } from './schedule-swap.service';

const at = (date: string, time: string) => new Date(`${date}T${time}+09:00`);
const TODAY = '2026-12-21';

// Olivia (kategori PST) tidak hadir pada jadwal 21 Des 2026 pukul 08.00-16.00.
const absent: AbsentAssignment = {
    id: 'a1',
    userId: 'x1',
    period: '2026-12',
    replacementId: null,
    user: { name: 'Olivia' },
    schedule: {
        id: 's1',
        date: new Date('2026-12-21T00:00:00.000Z'),
        startTime: '08:00',
        endTime: '16:00',
        categoryId: 'c1',
        category: { name: 'PST' },
    },
};

// Amelia belum berjaga dan punya jadwal 28 Des.
const row = (id: string, userId: string, name: string, date: string, scheduleId = `s-${date}`) => ({
    id,
    userId,
    user: { name, phone: `62812${userId}` },
    schedule: {
        id: scheduleId,
        date: new Date(`${date}T00:00:00.000Z`),
        startTime: '09:00',
        endTime: '17:00',
    },
});

function setup(rows = [row('a2', 'y1', 'Amelia', '2026-12-28')]) {
    const tx = {
        scheduleAssignment: {
            findMany: jest.fn().mockResolvedValue(rows),
            delete: jest.fn().mockResolvedValue({}),
            create: jest.fn().mockResolvedValueOnce({ id: 'baru-y' }).mockResolvedValueOnce({ id: 'baru-x' }),
        },
        user: {
            findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 'x1', name: 'Olivia', phone: '6281211111111' }),
        },
    };
    const prisma = {
        user: { findMany: jest.fn().mockResolvedValue([{ id: 'admin1', phone: '6281100000000' }]) },
    };
    const notifications = { enqueue: jest.fn().mockResolvedValue(3) };
    const settings = {
        getTemplate: jest.fn(async (key: TemplateKey) => TEMPLATE_DEFINITIONS[key].body),
    };
    const config = { get: () => 'https://sipadu.example.id' };
    const service = new ScheduleSwapService(
        prisma as never,
        notifications as never,
        settings as never,
        config as never,
    );
    return { service, tx, prisma, notifications, settings };
}

const ctx = (now: Date, today = TODAY, random: () => number = () => 0) => ({
    now,
    today,
    replacementConfirmMinutes: 60,
    random,
});

describe('ScheduleSwapService.swapInTransaction', () => {
    it('menukar posisi: pengganti masuk ke tanggal petugas yang absen, petugas yang absen pindah ke tanggal pengganti', async () => {
        const { service, tx } = setup();

        const result = await service.swapInTransaction(tx as never, absent, ctx(at(TODAY, '11:00:00')));

        expect(tx.scheduleAssignment.delete).toHaveBeenCalledWith({ where: { id: 'a2' } });
        // Amelia menjaga tanggal 21 Des, dengan waktu konfirmasi sendiri (60 menit sejak ditunjuk).
        expect(tx.scheduleAssignment.create).toHaveBeenNthCalledWith(1, {
            data: {
                scheduleId: 's1',
                userId: 'y1',
                period: '2026-12',
                autoPlotted: true,
                deadlineAt: at(TODAY, '12:00:00'),
            },
            select: { id: true },
        });
        // Olivia pindah ke tanggal 28 Des.
        expect(tx.scheduleAssignment.create).toHaveBeenNthCalledWith(2, {
            data: { scheduleId: 's-2026-12-28', userId: 'x1', period: '2026-12', autoPlotted: true },
            select: { id: true },
        });
        expect(result).toMatchObject({
            swapped: true,
            absentee: { name: 'Olivia' },
            replacement: { id: 'y1', name: 'Amelia' },
            newAssignmentId: 'baru-y',
            movedAssignmentId: 'baru-x',
            moved: { date: '2026-12-28', startTime: '09:00', endTime: '17:00' },
        });
    });

    it('syarat pasangan tukar: sekategori, aktif, belum berjaga, tanpa jadwal di tanggal itu, dan jadwalnya di belakang', async () => {
        const { service, tx } = setup();

        await service.swapInTransaction(tx as never, absent, ctx(at(TODAY, '11:00:00')));

        expect(tx.scheduleAssignment.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    status: 'MENUNGGU',
                    period: '2026-12',
                    schedule: {
                        categoryId: 'c1',
                        date: { gt: absent.schedule.date },
                        assignments: { none: { userId: 'x1' } },
                    },
                    user: {
                        role: 'PETUGAS',
                        isActive: true,
                        id: { not: 'x1' },
                        assignments: {
                            none: {
                                OR: [
                                    { schedule: { date: absent.schedule.date } },
                                    { period: '2026-12', status: 'HADIR' },
                                ],
                            },
                        },
                    },
                },
            }),
        );
    });

    it('tanggal mendatang: pengganti memakai aturan konfirmasi biasa (tanpa batas khusus)', async () => {
        const { service, tx } = setup();
        const future: AbsentAssignment = {
            ...absent,
            schedule: { ...absent.schedule, date: new Date('2026-12-23T00:00:00.000Z') },
        };

        const result = await service.swapInTransaction(tx as never, future, ctx(at(TODAY, '09:00:00')));

        expect(result).toMatchObject({ swapped: true, deadlineAt: null });
        expect(tx.scheduleAssignment.create).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({ data: expect.objectContaining({ deadlineAt: null }) }),
        );
    });

    it('batas konfirmasi pengganti tidak melewati jam selesai shift', async () => {
        const { service, tx } = setup();

        await service.swapInTransaction(tx as never, absent, ctx(at(TODAY, '15:30:00')));

        expect(tx.scheduleAssignment.create).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({ data: expect.objectContaining({ deadlineAt: at(TODAY, '16:00:00') }) }),
        );
    });

    it('memilih acak di antara petugas yang memenuhi syarat', async () => {
        const rows = [
            row('a2', 'y1', 'Amelia', '2026-12-28'),
            row('a3', 'y2', 'Rina', '2026-12-29'),
            row('a4', 'y3', 'Doni', '2026-12-30'),
        ];

        const first = setup(rows);
        const low = await first.service.swapInTransaction(first.tx as never, absent, ctx(at(TODAY, '11:00:00'), TODAY, () => 0));
        const last = setup(rows);
        const high = await last.service.swapInTransaction(last.tx as never, absent, ctx(at(TODAY, '11:00:00'), TODAY, () => 0.99));

        expect(low).toMatchObject({ replacement: { name: 'Amelia' } });
        expect(high).toMatchObject({ replacement: { name: 'Doni' } });
    });

    it('usulan pengganti dari petugas yang izin didahulukan bila memenuhi syarat', async () => {
        const { service, tx } = setup([
            row('a2', 'y1', 'Amelia', '2026-12-28'),
            row('a3', 'y2', 'Rina', '2026-12-29'),
        ]);

        const result = await service.swapInTransaction(
            tx as never,
            { ...absent, replacementId: 'y2' },
            ctx(at(TODAY, '11:00:00')),
        );

        expect(result).toMatchObject({ replacement: { id: 'y2', name: 'Rina' } });
    });

    it('tidak ada petugas yang belum berjaga: tidak menukar apa pun', async () => {
        const { service, tx } = setup([]);

        const result = await service.swapInTransaction(tx as never, absent, ctx(at(TODAY, '11:00:00')));

        expect(result).toEqual({ swapped: false });
        expect(tx.scheduleAssignment.delete).not.toHaveBeenCalled();
        expect(tx.scheduleAssignment.create).not.toHaveBeenCalled();
    });

    it('tanggal yang sudah lewat atau shift yang sudah selesai tidak ditukar', async () => {
        const { service, tx } = setup();

        expect(await service.swapInTransaction(tx as never, absent, ctx(at(TODAY, '11:00:00'), '2026-12-22'))).toEqual({
            swapped: false,
        });
        expect(await service.swapInTransaction(tx as never, absent, ctx(at(TODAY, '16:30:00')))).toEqual({
            swapped: false,
        });
        expect(tx.scheduleAssignment.findMany).not.toHaveBeenCalled();
    });
});

describe('ScheduleSwapService.notifySwap', () => {
    const swapped = {
        swapped: true as const,
        absentee: { id: 'x1', name: 'Olivia', phone: '6281211111111' },
        replacement: { id: 'y1', name: 'Amelia', phone: '6281222222222' },
        newAssignmentId: 'baru-y',
        movedAssignmentId: 'baru-x',
        moved: { date: '2026-12-28', startTime: '09:00', endTime: '17:00' },
        deadlineAt: at(TODAY, '12:00:00'),
    };

    it('memberi tahu pengganti, petugas yang absen, dan admin dengan isi yang sesuai', async () => {
        const { service, notifications } = setup();

        await service.notifySwap(absent, swapped, 'IZIN');

        const [items] = notifications.enqueue.mock.calls[0];
        expect(items).toHaveLength(3);
        const byType = (type: string) => items.find((item: { type: string }) => item.type === type);

        const admin = byType(NotificationType.PLOTTING_ADMIN);
        expect(admin).toMatchObject({ userId: 'admin1', dedupeKey: 'plot:a1:admin1' });
        expect(admin.message).toContain('Mengajukan izin');
        expect(admin.message).toContain('Amelia menggantikan');

        const pengganti = byType(NotificationType.JADWAL_PENGGANTI);
        expect(pengganti).toMatchObject({ userId: 'y1', target: '6281222222222', dedupeKey: 'tukar-y:baru-y' });
        expect(pengganti.message).toContain('menggantikan Olivia');
        expect(pengganti.message).toContain('pukul 12.00 WIT');
        expect(pengganti.message).toContain('Senin, 28 Desember 2026');

        const petugas = byType(NotificationType.JADWAL_TUKAR);
        expect(petugas).toMatchObject({ userId: 'x1', target: '6281211111111', dedupeKey: 'tukar-x:baru-x' });
        expect(petugas.message).toContain('Anda mengajukan izin');
        expect(petugas.message).toContain('digantikan oleh Amelia');
    });

    it('penyebab tidak konfirmasi tampil di pesan petugas dan admin', async () => {
        const { service, notifications } = setup();

        await service.notifySwap(absent, swapped, 'TIDAK_KONFIRMASI');

        const [items] = notifications.enqueue.mock.calls[0];
        const texts = items.map((item: { message: string }) => item.message).join('\n');
        expect(texts).toContain('Anda tidak mengonfirmasi kehadiran');
        expect(texts).toContain('Tidak mengonfirmasi jadwal');
    });

    it('gagal membuat notifikasi tidak melempar error', async () => {
        const { service, notifications } = setup();
        const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        notifications.enqueue.mockRejectedValue(new Error('antrean penuh'));

        await expect(service.notifySwap(absent, swapped, 'IZIN')).resolves.toBeUndefined();

        expect(logError).toHaveBeenCalled();
        logError.mockRestore();
    });
});