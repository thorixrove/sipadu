import { BadRequestException, Logger } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { MyScheduleService } from './my-schedule.service';
import { TEMPLATE_DEFINITIONS, type TemplateKey } from '../notifications/message-template-defaults'

// Penugasan petugas Olivia (kategori PST) pada 21 Des 2026 pukul 08.00; batas konfirmasi 11.00 WIT.
const pending = {
    status: 'MENUNGGU',
    scheduleId: 's1',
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
        config as never,
    );
    return { service, prisma, notifications, settings };
}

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