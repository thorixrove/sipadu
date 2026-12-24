import { BadRequestException, Logger } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { MyScheduleService } from './my-schedule.service';
import { TEMPLATE_DEFINITIONS, type TemplateKey } from '../notifications/message-template-defaults'

// Penugasan petugas Olivia (kategori PST) pada 21 Des 2026 pukul 08.00; batas konfirmasi 11.00 WIT.
const pending = {
    status: 'MENUNGGU',
    scheduleId: 's1',
    period: '2026-12',
    user: { name: 'Olivia' },
    schedule: {
        date: new Date('2026-12-21T00:00:00.000Z'),
        startTime: '08:00',
        endTime: '16:00',
        categoryId: 'c1',
        category: { name: 'PST' },
    },
};

function setup() {
    const prisma = {
        $transaction: jest.fn((callback: (client: object) => unknown) => callback({})),
        scheduleAssignment: {
            findFirst: jest.fn().mockResolvedValue(pending),
            update: jest.fn().mockResolvedValue({}),
        },
        user: {
            findFirst: jest.fn(),
            findMany: jest.fn().mockResolvedValue([{ id: 'admin1', phone: '6281100000000' }]),
        },
    };
    const notifications = { enqueue: jest.fn().mockResolvedValue(1) };
    const settings = {
        getTemplate: jest.fn(async (key: TemplateKey) => TEMPLATE_DEFINITIONS[key].body),
        getTiming: jest.fn().mockResolvedValue({ confirmDeadlineMinutes: 180, replacementConfirmMinutes: 60 }),
    };
    // Bawaan: tidak ada petugas yang bisa ditukar, sehingga admin diminta menyesuaikan manual.
    const swapper = {
        swapInTransaction: jest.fn().mockResolvedValue({ swapped: false }),
        notifySwap: jest.fn().mockResolvedValue(undefined),
    };
    const clock = {
        now: () => new Date('2026-12-20T00:00:00.000Z'),
        todayWit: () => '2026-12-20',
    };
    const config = {
        get: (key: string) => (key === 'FRONTEND_URL' ? 'https://sipadu.example.id' : undefined),
    };
    const service = new MyScheduleService(
        prisma as never,
        clock as never,
        {} as never,
        notifications as never,
        settings as never,
        swapper as never,
        config as never,
    );
    return { service, prisma, notifications, settings, swapper };
}

describe('MyScheduleService - rekan jaga', () => {
    // Jadwal 24 Des: tasya (yang melihat), Amelia izin, wanna berjaga.
    const record = (assignments: { userId: string; status: string; name: string }[]) => ({
        id: 'a9',
        status: 'MENUNGGU',
        izinReason: null,
        replacement: null,
        autoPlotted: false,
        deadlineAt: null,
        attendance: null,
        schedule: {
            date: new Date('2026-12-24T00:00:00.000Z'),
            startTime: '08:00',
            endTime: '16:00',
            assignments: assignments.map((item) => ({
                userId: item.userId,
                status: item.status,
                user: { name: item.name },
            })),
        },
    });

    it('petugas yang izin atau tidak hadir tidak ditampilkan sebagai rekan', async () => {
        const { service, prisma } = setup();
        Object.assign(prisma.scheduleAssignment, { findMany: jest.fn().mockResolvedValue([]) });
        prisma.scheduleAssignment.findFirst.mockResolvedValue(
            record([
                { userId: 'u1', status: 'MENUNGGU', name: 'tasya' },
                { userId: 'u2', status: 'IZIN', name: 'Amelia' },
                { userId: 'u3', status: 'MENUNGGU', name: 'wanna' },
                { userId: 'u4', status: 'TIDAK_HADIR', name: 'Doni' },
            ]),
        );

        const result = await service.get('u1');

        expect(result.current?.partners).toEqual(['wanna']);
    });

    it('rekan yang sudah hadir atau masih menunggu tetap tampil', async () => {
        const { service, prisma } = setup();
        Object.assign(prisma.scheduleAssignment, { findMany: jest.fn().mockResolvedValue([]) });
        prisma.scheduleAssignment.findFirst.mockResolvedValue(
            record([
                { userId: 'u1', status: 'MENUNGGU', name: 'tasya' },
                { userId: 'u2', status: 'HADIR', name: 'Amelia' },
                { userId: 'u3', status: 'MENUNGGU', name: 'wanna' },
            ]),
        );

        const result = await service.get('u1');

        expect(result.current?.partners).toEqual(['Amelia', 'wanna']);
    });
});

describe('MyScheduleService - izin', () => {
    it('izin tanpa usulan: tersimpan dan admin diberi tahu', async () => {
        const { service, prisma, notifications } = setup();

        await service.submitIzin('u1', 'a1', { reason: 'Anak sakit' });

        expect(prisma.scheduleAssignment.update).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({ status: 'IZIN', replacementId: null }),
            }),
        );
        const [items] = notifications.enqueue.mock.calls[0];
        expect(items).toHaveLength(1);
        expect(items[0]).toMatchObject({
            userId: 'admin1',
            type: NotificationType.IZIN_ADMIN,
            target: '6281100000000',
            dedupeKey: 'izin:a1:admin1',
        });
        expect(items[0].message).toContain('Olivia (PST)');
        expect(items[0].message).toContain('Usulan pengganti: belum ada');
    });

    it('izin langsung menukar posisi dengan petugas yang belum berjaga; admin diberi tahu lewat layanan tukar', async () => {
        const { service, notifications, swapper } = setup();
        const swap = {
            swapped: true,
            absentee: { id: 'u1', name: 'Olivia', phone: '1' },
            replacement: { id: 'y1', name: 'Amelia', phone: '2' },
            newAssignmentId: 'baru-y',
            movedAssignmentId: 'baru-x',
            moved: { date: '2026-12-28', startTime: '08:00', endTime: '16:00' },
            deadlineAt: null,
        };
        swapper.swapInTransaction.mockResolvedValue(swap);

        const result = await service.submitIzin('u1', 'a1', { reason: 'Anak sakit' });

        expect(swapper.swapInTransaction).toHaveBeenCalledWith(
            {},
            expect.objectContaining({ id: 'a1', userId: 'u1', period: '2026-12', replacementId: null }),
            expect.objectContaining({ today: '2026-12-20', replacementConfirmMinutes: 60 }),
        );
        expect(swapper.notifySwap).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1' }), swap, 'IZIN');
        // Pesan "sesuaikan manual" tidak dikirim karena sudah ditukar.
        expect(notifications.enqueue).not.toHaveBeenCalled();
        expect(result.swap).toEqual({ with: 'Amelia', movedTo: '2026-12-28' });
    });

    it('usulan pengganti diteruskan ke layanan tukar sebagai pilihan utama', async () => {
        const { service, prisma, swapper } = setup();
        prisma.user.findFirst.mockResolvedValue({ id: 'u2', name: 'Amelia' });

        await service.submitIzin('u1', 'a1', { reason: 'Anak sakit', replacementId: 'u2' });

        expect(swapper.swapInTransaction).toHaveBeenCalledWith(
            {},
            expect.objectContaining({ replacementId: 'u2' }),
            expect.anything(),
        );
    });

    it('gagal menukar tidak menggagalkan izin: admin diminta menyesuaikan manual', async () => {
        const { service, notifications, swapper } = setup();
        const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        swapper.swapInTransaction.mockRejectedValue(new Error('bentrok'));

        const result = await service.submitIzin('u1', 'a1', { reason: 'Anak sakit' });

        expect(result.swap).toBeNull();
        expect(notifications.enqueue).toHaveBeenCalledTimes(1);
        expect(notifications.enqueue.mock.calls[0][0][0].type).toBe(NotificationType.IZIN_ADMIN);
        logError.mockRestore();
    });

    it('pesan ke admin memakai template dari pengaturan', async () => {
        const { service, notifications, settings } = setup();
        settings.getTemplate.mockResolvedValue('IZIN: {petugas} / {alasan}');

        await service.submitIzin('u1', 'a1', { reason: 'Anak sakit' });

        expect(settings.getTemplate).toHaveBeenCalledWith('IZIN_ADMIN');
        expect(notifications.enqueue.mock.calls[0][0][0].message).toBe('IZIN: Olivia / Anak sakit');
    });

    it('izin dengan usulan pengganti yang memenuhi syarat', async () => {
        const { service, prisma, notifications } = setup();
        prisma.user.findFirst.mockResolvedValue({ id: 'u2', name: 'Amelia' });

        const result = await service.submitIzin('u1', 'a1', { reason: 'Anak sakit', replacementId: 'u2' });

        expect(result.replacement).toEqual({ id: 'u2', name: 'Amelia' });
        // Pengganti harus aktif, sekategori, bukan dirinya, dan belum berjaga pada tanggal itu.
        expect(prisma.user.findFirst).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({
                    id: 'u2',
                    isActive: true,
                    categoryId: 'c1',
                    assignments: { none: { schedule: { date: pending.schedule.date } } },
                }),
            }),
        );
        expect(prisma.scheduleAssignment.update).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ replacementId: 'u2' }) }),
        );
        expect(notifications.enqueue.mock.calls[0][0][0].message).toContain('Usulan pengganti: Amelia');
    });

    it('usulan yang tidak memenuhi syarat ditolak dan izin tidak tersimpan', async () => {
        const { service, prisma, notifications } = setup();
        prisma.user.findFirst.mockResolvedValue(null);

        await expect(
            service.submitIzin('u1', 'a1', { reason: 'Anak sakit', replacementId: 'u9' }),
        ).rejects.toBeInstanceOf(BadRequestException);
        expect(prisma.scheduleAssignment.update).not.toHaveBeenCalled();
        expect(notifications.enqueue).not.toHaveBeenCalled();
    });

    it('gagal membuat notifikasi admin tidak menggagalkan izin', async () => {
        const { service, notifications } = setup();
        const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        notifications.enqueue.mockRejectedValue(new Error('antrean penuh'));

        await expect(service.submitIzin('u1', 'a1', { reason: 'Anak sakit' })).resolves.toMatchObject({
            status: 'IZIN',
        });
        expect(logError).toHaveBeenCalled();
        logError.mockRestore();
    });

    it('daftar calon pengganti: petugas aktif sekategori tanpa jadwal pada tanggal itu', async () => {
        const { service, prisma } = setup();
        prisma.user.findMany.mockResolvedValue([{ id: 'u2', name: 'Amelia' }]);

        const result = await service.replacementCandidates('u1', 'a1');

        expect(result).toEqual([{ id: 'u2', name: 'Amelia' }]);
        expect(prisma.user.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    role: 'PETUGAS',
                    isActive: true,
                    categoryId: 'c1',
                    id: { not: 'u1' },
                    assignments: { none: { schedule: { date: pending.schedule.date } } },
                },
            }),
        );
    });
});