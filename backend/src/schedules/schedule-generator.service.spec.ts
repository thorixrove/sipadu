import { NotFoundException } from '@nestjs/common';
import { datesInPeriod } from '../common/utils/date.util';
import { ScheduleGeneratorService } from './schedule-generator.service';

const PERIOD = '2030-03';
// Senin 4 dan Selasa 5 Maret 2030; tanggal lain dikecualikan agar hasilnya mudah diperiksa.
const KEEP = ['2030-03-04', '2030-03-05'];
const excludeDates = datesInPeriod(PERIOD).filter((date) => !KEEP.includes(date));

const rule = (shiftSize: number) => ({ shiftSize, startTime: '07:30', endTime: '15:30' });
const petugas = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `u${index + 1}` }));

function setup(
    options: {
        category?: ReturnType<typeof rule> | null;
        users?: { id: string }[];
        existing?: unknown[];
    } = {},
) {
    const prisma = {
        category: { findUnique: jest.fn().mockResolvedValue(options.category ?? rule(3)) },
        schedule: {
            findMany: jest.fn().mockResolvedValue(options.existing ?? []),
            create: jest.fn().mockResolvedValue({ id: 'baru' }),
        },
        user: { findMany: jest.fn().mockResolvedValue(options.users ?? petugas(6)) },
        scheduleAssignment: {
            findMany: jest.fn().mockResolvedValue([]),
            createMany: jest.fn().mockResolvedValue({ count: 0 }),
        },
        $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
    };
    return { service: new ScheduleGeneratorService(prisma as never), prisma };
}

const dto = { period: PERIOD, categoryId: 'c1', excludeDates };

describe('ScheduleGeneratorService - aturan kategori', () => {
    it('jumlah petugas per hari dan jam mengikuti kategori', async () => {
        const { service, prisma } = setup({ category: rule(3) });

        const result = await service.generate(dto);

        expect(prisma.schedule.create).toHaveBeenCalledTimes(2);
        for (const [call] of prisma.schedule.create.mock.calls) {
            expect(call.data).toMatchObject({ categoryId: 'c1', startTime: '07:30', endTime: '15:30' });
            expect(call.data.assignments.create).toHaveLength(3);
        }
        expect(result.createdAssignments).toBe(6);
        expect(result.shortage).toBe(0);
    });

    it('kategori 1 petugas per hari hanya membuat satu penugasan per tanggal', async () => {
        const { service, prisma } = setup({ category: rule(1), users: petugas(4) });

        await service.generate(dto);

        for (const [call] of prisma.schedule.create.mock.calls) {
            expect(call.data.assignments.create).toHaveLength(1);
        }
    });

    it('kekurangan petugas dihitung dari jumlah per hari kategori', async () => {
        const { service } = setup({ category: rule(3), users: petugas(4) });

        const result = await service.generate(dto);

        // 2 hari x 3 petugas = 6 dibutuhkan, tersedia 4.
        expect(result.shortage).toBe(2);
    });

    it('tanggal yang sebagian terisi hanya ditambah sisa kebutuhannya', async () => {
        const existing = [
            {
                id: 's9',
                date: new Date('2030-03-04T00:00:00.000Z'),
                assignments: [{ userId: 'x1' }, { userId: 'x2' }],
            },
        ];
        const { service, prisma } = setup({ category: rule(3), existing });

        await service.generate(dto);

        // 4 Maret butuh 1 lagi (3 - 2), 5 Maret dibuat penuh.
        expect(prisma.scheduleAssignment.createMany).toHaveBeenCalledTimes(1);
        expect(prisma.scheduleAssignment.createMany.mock.calls[0][0].data).toHaveLength(1);
        expect(prisma.schedule.create).toHaveBeenCalledTimes(1);
        expect(prisma.schedule.create.mock.calls[0][0].data.assignments.create).toHaveLength(3);
    });

    it('kategori yang tidak ditemukan ditolak', async () => {
        const { service, prisma } = setup();
        prisma.category.findUnique.mockResolvedValue(null);

        await expect(service.generate(dto)).rejects.toBeInstanceOf(NotFoundException);
    });
});