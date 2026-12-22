import { ConflictException, NotFoundException } from '@nestjs/common';
import { SchedulesService } from './schedules.service';

const DATE = '2026-12-21';
const dto = { date: DATE, userId: 'u1', categoryId: 'c1', force: true };
const category = { shiftSize: 3, startTime: '07:30', endTime: '15:30' };

function setup(rule = category, assignedCount = 0) {
    const assigned = Array.from({ length: assignedCount }, (_, index) => ({ userId: `x${index}` }));
    const prisma = {
        user: { findFirst: jest.fn().mockResolvedValue({ isActive: true, categoryId: 'c1' }) },
        category: { findUnique: jest.fn().mockResolvedValue(rule) },
        schedule: {
            findUnique: jest.fn().mockResolvedValue(assignedCount > 0 ? { assignments: assigned } : null),
        },
        scheduleAssignment: {
            count: jest.fn().mockResolvedValue(0),
            create: jest.fn().mockResolvedValue({
                id: 'a1',
                status: 'MENUNGGU',
                izinReason: null,
                replacement: null,
                autoPlotted: false,
                schedule: {
                    id: 's1',
                    date: new Date('2026-12-21T00:00:00.000Z'),
                    startTime: rule.startTime,
                    endTime: rule.endTime,
                },
                user: { id: 'u1', name: 'Olivia', phone: '6281211111111', username: 'olivia@x.id' },
                attendance: null,
            }),
        },
    };
    return { service: new SchedulesService(prisma as never), prisma };
}

describe('SchedulesService.add - aturan kategori', () => {
    it('jadwal baru memakai jam masuk dan jam selesai kategori', async () => {
        const { service, prisma } = setup();

        const row = await service.add(dto);

        const data = prisma.scheduleAssignment.create.mock.calls[0][0].data;
        expect(data.schedule.connectOrCreate.create).toMatchObject({
            categoryId: 'c1',
            startTime: '07:30',
            endTime: '15:30',
        });
        expect(row).toMatchObject({ startTime: '07:30', endTime: '15:30' });
    });

    it('kapasitas per hari mengikuti jumlah petugas kategori', async () => {
        // Kategori 3 petugas per hari: dengan 2 petugas masih boleh menambah.
        await expect(setup(category, 2).service.add(dto)).resolves.toBeDefined();

        // Dengan 3 petugas sudah penuh.
        await expect(setup(category, 3).service.add(dto)).rejects.toThrow(
            'Tanggal tersebut sudah terisi 3 petugas.',
        );
    });

    it('kategori 1 petugas per hari langsung penuh setelah satu petugas', async () => {
        const single = { shiftSize: 1, startTime: '08:00', endTime: '16:00' };

        await expect(setup(single, 1).service.add(dto)).rejects.toBeInstanceOf(ConflictException);
    });

    it('kategori yang tidak ditemukan ditolak', async () => {
        const { service, prisma } = setup();
        prisma.category.findUnique.mockResolvedValue(null);

        await expect(service.add(dto)).rejects.toBeInstanceOf(NotFoundException);
        expect(prisma.scheduleAssignment.create).not.toHaveBeenCalled();
    });
});