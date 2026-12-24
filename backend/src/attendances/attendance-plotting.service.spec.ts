import { Logger } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { AttendancePlottingService, OverdueAssignment } from './attendance-plotting.service';
import { TEMPLATE_DEFINITIONS, type TemplateKey } from '../notifications/message-template-defaults';

const at = (time: string) => new Date(`2026-12-21T${time}+09:00`);
const TODAY = '2026-12-21';

// Olivia (kategori PST) jaga 21 Des 2026 pukul 08.00-16.00 dan tidak mengonfirmasi.
const overdue: OverdueAssignment = {
    id: 'a1',
    userId: 'u1',
    period: '2026-12',
    autoPlotted: false,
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

function setup(candidates = [{ id: 'u2', name: 'Amelia', phone: '6281222222222' }]) {
    const tx = {
        scheduleAssignment: {
            updateMany: jest.fn().mockResolvedValue({ count: 1 }),
            groupBy: jest.fn().mockResolvedValue([]),
            create: jest.fn().mockResolvedValue({ id: 'baru1' }),
        },
        user: { findMany: jest.fn().mockResolvedValue(candidates) },
    };
    const prisma = {
        $transaction: jest.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
        user: { findMany: jest.fn().mockResolvedValue([{ id: 'admin1', phone: '6281100000000' }]) },
    };
    const notifications = { enqueue: jest.fn().mockResolvedValue(2) };
    const settings = {
        getTemplate: jest.fn(async (key: TemplateKey) => TEMPLATE_DEFINITIONS[key].body),
        getTiming: jest.fn().mockResolvedValue({ confirmDeadlineMinutes: 180, replacementConfirmMinutes: 60 }),
    };
    // Bawaan: tidak ada petugas yang bisa ditukar, sehingga jalur pengganti baru yang dipakai.
    const swapper = {
        swapInTransaction: jest.fn().mockResolvedValue({ swapped: false }),
        notifySwap: jest.fn().mockResolvedValue(undefined),
    };
    const config = { get: () => 'https://sipadu.example.id' };
    const service = new AttendancePlottingService(
        prisma as never,
        notifications as never,
        settings as never,
        swapper as never,
        config as never,
    );
    return { service, tx, prisma, notifications, settings, swapper };
}

describe('AttendancePlottingService', () => {
    it('menunjuk pengganti acak, memberi waktu konfirmasi sendiri, dan memberi tahu pengganti serta admin', async () => {
        const { service, tx, notifications } = setup();

        await service.handle(overdue, at('11:00:00'), TODAY, () => 0);

        expect(tx.scheduleAssignment.updateMany).toHaveBeenCalledWith({
            where: { id: 'a1', status: 'MENUNGGU' },
            data: { status: 'TIDAK_HADIR' },
        });
        expect(tx.scheduleAssignment.create).toHaveBeenCalledWith({
            data: {
                scheduleId: 's1',
                userId: 'u2',
                period: '2026-12',
                autoPlotted: true,
                deadlineAt: at('12:00:00'),
            },
            select: { id: true },
        });

        const [items] = notifications.enqueue.mock.calls[0];
        expect(items).toHaveLength(2);
        const admin = items.find((i: { type: string }) => i.type === NotificationType.PLOTTING_ADMIN);
        const pengganti = items.find((i: { type: string }) => i.type === NotificationType.JADWAL_PENGGANTI);
        expect(admin).toMatchObject({ userId: 'admin1', dedupeKey: 'plot:a1:admin1' });
        expect(admin.message).toContain('Amelia');
        expect(pengganti).toMatchObject({
            userId: 'u2',
            target: '6281222222222',
            dedupeKey: 'pengganti:baru1',
        });
        expect(pengganti.message).toContain('Olivia');
        expect(pengganti.message).toContain('pukul 12.00 WIT');
    });

    it('waktu konfirmasi pengganti dan template mengikuti pengaturan admin', async () => {
        const { service, tx, notifications, settings } = setup();
        settings.getTiming.mockResolvedValue({ confirmDeadlineMinutes: 180, replacementConfirmMinutes: 30 });
        settings.getTemplate.mockImplementation(async (key: TemplateKey) =>
            key === 'PENGGANTI' ? 'Ganti {petugas_digantikan}, konfirmasi {batas_konfirmasi}' : TEMPLATE_DEFINITIONS[key].body,
        );

        await service.handle(overdue, at('11:00:00'), TODAY, () => 0);

        expect(tx.scheduleAssignment.create).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ deadlineAt: at('11:30:00') }) }),
        );
        const [items] = notifications.enqueue.mock.calls[0];
        const pengganti = items.find((i: { type: string }) => i.type === NotificationType.JADWAL_PENGGANTI);
        expect(pengganti.message).toBe('Ganti Olivia, konfirmasi 11.30');
    });

    it('posisi ditukar dengan petugas yang belum berjaga: tidak ada pengganti baru, semua pihak diberi tahu lewat layanan tukar', async () => {
        const { service, tx, notifications, swapper } = setup();
        const swap = {
            swapped: true,
            absentee: { id: 'u1', name: 'Olivia', phone: '1' },
            replacement: { id: 'y1', name: 'Amelia', phone: '2' },
            newAssignmentId: 'baru-y',
            movedAssignmentId: 'baru-x',
            moved: { date: '2026-12-28', startTime: '08:00', endTime: '16:00' },
            deadlineAt: at('12:00:00'),
        };
        swapper.swapInTransaction.mockResolvedValue(swap);
        const random = () => 0.3;

        await service.handle(overdue, at('11:00:00'), TODAY, random);

        expect(tx.scheduleAssignment.updateMany).toHaveBeenCalledWith({
            where: { id: 'a1', status: 'MENUNGGU' },
            data: { status: 'TIDAK_HADIR' },
        });
        expect(swapper.swapInTransaction).toHaveBeenCalledWith(tx, overdue, {
            now: at('11:00:00'),
            today: TODAY,
            replacementConfirmMinutes: 60,
            random,
        });
        expect(swapper.notifySwap).toHaveBeenCalledWith(overdue, swap, 'TIDAK_KONFIRMASI');
        // Jalur pengganti baru tidak dipakai.
        expect(tx.user.findMany).not.toHaveBeenCalled();
        expect(tx.scheduleAssignment.create).not.toHaveBeenCalled();
        expect(notifications.enqueue).not.toHaveBeenCalled();
    });

    it('pengganti hasil tukar yang juga tidak konfirmasi tidak ditukar lagi', async () => {
        const { service, swapper } = setup();

        await service.handle({ ...overdue, autoPlotted: true }, at('12:00:00'), TODAY, () => 0);

        expect(swapper.swapInTransaction).not.toHaveBeenCalled();
    });

    it('kandidat: petugas aktif sekategori, bukan dirinya, dan belum punya jadwal pada tanggal itu', async () => {
        const { service, tx } = setup();

        await service.handle(overdue, at('11:00:00'), TODAY, () => 0);

        expect(tx.user.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    role: 'PETUGAS',
                    isActive: true,
                    categoryId: 'c1',
                    id: { not: 'u1' },
                    assignments: { none: { schedule: { date: overdue.schedule.date } } },
                },
            }),
        );
    });

    it('mendahulukan kandidat yang beban jaganya bulan ini paling sedikit', async () => {
        const { service, tx } = setup([
            { id: 'u2', name: 'Amelia', phone: '6281222222222' },
            { id: 'u3', name: 'Rina', phone: '6281233333333' },
        ]);
        tx.scheduleAssignment.groupBy.mockResolvedValue([{ userId: 'u2', _count: { _all: 1 } }]);

        await service.handle(overdue, at('11:00:00'), TODAY, () => 0);

        expect(tx.scheduleAssignment.create).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ userId: 'u3' }) }),
        );
    });

    it('batas konfirmasi pengganti tidak melewati jam selesai shift', async () => {
        const { service, tx } = setup();

        await service.handle(overdue, at('15:30:00'), TODAY, () => 0);

        expect(tx.scheduleAssignment.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({ deadlineAt: at('16:00:00') }),
            }),
        );
    });

    it('tanpa kandidat: hanya ditandai Tidak Hadir dan admin diminta menyesuaikan manual', async () => {
        const { service, tx, notifications } = setup([]);

        await service.handle(overdue, at('11:00:00'), TODAY, () => 0);

        expect(tx.scheduleAssignment.create).not.toHaveBeenCalled();
        const [items] = notifications.enqueue.mock.calls[0];
        expect(items).toHaveLength(1);
        expect(items[0].type).toBe(NotificationType.PLOTTING_ADMIN);
        expect(items[0].message).toContain('Tidak ada petugas pengganti');
    });

    it('pengganti yang juga tidak konfirmasi tidak diganti lagi; admin diberi tahu', async () => {
        const { service, tx, notifications } = setup();

        await service.handle({ ...overdue, autoPlotted: true }, at('12:00:00'), TODAY, () => 0);

        expect(tx.user.findMany).not.toHaveBeenCalled();
        expect(tx.scheduleAssignment.create).not.toHaveBeenCalled();
        const [items] = notifications.enqueue.mock.calls[0];
        expect(items).toHaveLength(1);
        expect(items[0].message).toContain('Pengganti Tidak Mengonfirmasi');
    });

    it('jadwal hari yang sudah lewat atau shift selesai: hanya ditandai, tanpa plotting dan notifikasi', async () => {
        const { service, tx, notifications } = setup();

        await service.handle(overdue, at('11:00:00'), '2026-12-22', () => 0);
        await service.handle(overdue, at('16:30:00'), TODAY, () => 0);

        expect(tx.scheduleAssignment.updateMany).toHaveBeenCalledTimes(2);
        expect(tx.scheduleAssignment.create).not.toHaveBeenCalled();
        expect(notifications.enqueue).not.toHaveBeenCalled();
    });

    it('sudah diproses proses lain: tidak melakukan apa pun', async () => {
        const { service, tx, notifications } = setup();
        tx.scheduleAssignment.updateMany.mockResolvedValue({ count: 0 });

        await service.handle(overdue, at('11:00:00'), TODAY, () => 0);

        expect(tx.user.findMany).not.toHaveBeenCalled();
        expect(tx.scheduleAssignment.create).not.toHaveBeenCalled();
        expect(notifications.enqueue).not.toHaveBeenCalled();
    });

    it('gagal membuat notifikasi tidak membatalkan penunjukan', async () => {
        const { service, tx, notifications } = setup();
        const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        notifications.enqueue.mockRejectedValue(new Error('antrean penuh'));

        await expect(service.handle(overdue, at('11:00:00'), TODAY, () => 0)).resolves.toBeUndefined();

        expect(tx.scheduleAssignment.create).toHaveBeenCalled();
        expect(logError).toHaveBeenCalled();
        logError.mockRestore();
    });
});