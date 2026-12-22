import { RecapService } from './recap.service';

function setup() {
    const prisma = {
        $transaction: jest.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
        user: {
            findMany: jest.fn().mockResolvedValue([
                { id: 'u1', name: 'Olivia', phone: '6281211111111', category: { name: 'PST' } },
                { id: 'u2', name: 'Amelia', phone: '6281222222222', category: null },
            ]),
            count: jest.fn().mockResolvedValue(2),
        },
        scheduleAssignment: {
            groupBy: jest.fn().mockResolvedValue([
                { userId: 'u1', status: 'HADIR', _count: { _all: 2 } },
                { userId: 'u1', status: 'IZIN', _count: { _all: 1 } },
            ]),
        },
    };
    const clock = { todayWit: () => '2026-12-21' };
    const service = new RecapService(prisma as never, clock as never);
    const range = service.rangeFor({ scope: 'monthly', year: 2026, month: 12 } as never);
    return { service, prisma, range };
}

describe('RecapService.loadRows', () => {
    it('tanpa filter kategori: tidak ada syarat kategori', async () => {
        const { service, prisma, range } = setup();

        await service.loadRows(range, {});

        const where = prisma.user.findMany.mock.calls[0][0].where;
        expect(where.AND).toHaveLength(1);
        expect(JSON.stringify(where)).not.toContain('categoryId');
    });

    it('filter kategori masuk ke syarat pencarian petugas dan jumlahnya', async () => {
        const { service, prisma, range } = setup();

        await service.loadRows(range, { categoryId: 'c1' });

        const where = prisma.user.findMany.mock.calls[0][0].where;
        expect(where.AND).toContainEqual({ categoryId: 'c1' });
        expect(prisma.user.count).toHaveBeenCalledWith({ where });
    });

    it('filter kategori dan pencarian dipakai bersamaan', async () => {
        const { service, prisma, range } = setup();

        await service.loadRows(range, { categoryId: 'c1', search: 'oli' });

        const conditions = prisma.user.findMany.mock.calls[0][0].where.AND;
        expect(conditions).toHaveLength(3);
        expect(conditions).toContainEqual({ categoryId: 'c1' });
    });

    it('baris memuat nama kategori dan hitungan status', async () => {
        const { service, range } = setup();

        const { rows, total } = await service.loadRows(range, {});

        expect(total).toBe(2);
        expect(rows[0]).toMatchObject({ name: 'Olivia', category: 'PST', total: 3, hadir: 2, izin: 1 });
        expect(rows[1]).toMatchObject({ name: 'Amelia', category: null, total: 0 });
    });
});