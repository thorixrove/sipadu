import { DashboardService } from './dashboard.service';

function setup() {
    const prisma = {
        user: { count: jest.fn().mockResolvedValue(5) },
        scheduleAssignment: {
            groupBy: jest.fn().mockResolvedValue([{ status: 'HADIR', _count: { _all: 4 } }]),
            findMany: jest.fn().mockResolvedValue([
                {
                    id: 'a1',
                    status: 'HADIR',
                    user: { name: 'Olivia', phone: '6281211111111' },
                    schedule: { category: { name: 'PST' } },
                    attendance: { checkedInAt: new Date('2026-12-21T00:30:00.000Z') },
                },
            ]),
        },
    };
    const clock = { todayWit: () => '2026-12-21' };
    return { service: new DashboardService(prisma as never, clock as never), prisma };
}

describe('DashboardService.getDashboard', () => {
    it('tanpa kategori: menghitung semua kategori', async () => {
        const { service, prisma } = setup();

        await service.getDashboard();

        expect(prisma.user.count).toHaveBeenCalledWith({ where: { role: 'PETUGAS', isActive: true } });
        expect(prisma.scheduleAssignment.groupBy.mock.calls[0][0].where).toEqual({ period: '2026-12' });
        expect(JSON.stringify(prisma.scheduleAssignment.findMany.mock.calls[0][0].where)).not.toContain(
            'categoryId',
        );
    });

    it('dengan kategori: petugas aktif, ringkasan bulan, dan daftar hari ini ikut disaring', async () => {
        const { service, prisma } = setup();

        await service.getDashboard(undefined, 'c1');

        expect(prisma.user.count).toHaveBeenCalledWith({
            where: { role: 'PETUGAS', isActive: true, categoryId: 'c1' },
        });
        expect(prisma.scheduleAssignment.groupBy.mock.calls[0][0].where).toEqual({
            period: '2026-12',
            schedule: { categoryId: 'c1' },
        });
        expect(prisma.scheduleAssignment.findMany.mock.calls[0][0].where.schedule).toMatchObject({
            categoryId: 'c1',
        });
    });

    it('baris memuat nama kategori dan total mengikuti hasil', async () => {
        const { service } = setup();

        const result = await service.getDashboard();

        expect(result.items[0]).toMatchObject({ name: 'Olivia', category: 'PST', status: 'HADIR' });
        expect(result.totals).toMatchObject({ activePetugas: 5, hadir: 4, total: 4 });
    });
});