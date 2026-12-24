import { BadRequestException, ConflictException } from '@nestjs/common';
import { CategoriesService } from './categories.service';

const row = {
    id: 'c1',
    name: 'PST',
    createdAt: new Date(),
    shiftSize: 2,
    startTime: '08:00',
    endTime: '16:00',
};

function setup(overrides: Partial<typeof row> = {}) {
    const current = { ...row, ...overrides, _count: { users: 3, schedules: 0 } };
    const prisma = {
        category: {
            findMany: jest.fn().mockResolvedValue([{ ...row, _count: { users: 3 } }]),
            findUnique: jest.fn().mockResolvedValue(current),
            findFirst: jest.fn().mockResolvedValue(null),
            create: jest.fn().mockImplementation(async ({ data }) => ({ ...row, ...data })),
            update: jest.fn().mockImplementation(async ({ data }) => ({ ...current, ...data })),
        },
    };
    return { service: new CategoriesService(prisma as never), prisma };
}

describe('CategoriesService - aturan jadwal', () => {
    it('daftar kategori memuat jumlah petugas per hari dan jam', async () => {
        const { service } = setup();
        expect(await service.findAll()).toEqual([
            {
                id: 'c1',
                name: 'PST',
                petugasCount: 3,
                shiftSize: 2,
                startTime: '08:00',
                endTime: '16:00',
            },
        ]);
    });

    it('kategori baru tanpa aturan: hanya nama yang disimpan (kolom lain memakai bawaan database)', async () => {
        const { service, prisma } = setup();

        await service.create({ name: 'Satpam' });

        expect(prisma.category.create).toHaveBeenCalledWith({ data: { name: 'Satpam' } });
    });

    it('kategori baru dengan aturan sendiri', async () => {
        const { service } = setup();

        const created = await service.create({
            name: 'Satpam',
            shiftSize: 3,
            startTime: '07:00',
            endTime: '19:00',
        });

        expect(created).toMatchObject({
            name: 'Satpam',
            shiftSize: 3,
            startTime: '07:00',
            endTime: '19:00',
            petugasCount: 0,
        });
    });

    it('menolak jam selesai yang tidak setelah jam masuk', async () => {
        const { service, prisma } = setup();

        await expect(
            service.create({ name: 'Satpam', startTime: '16:00', endTime: '16:00' }),
        ).rejects.toBeInstanceOf(BadRequestException);
        await expect(
            service.create({ name: 'Satpam', startTime: '09:00', endTime: '09:00' }),
        ).rejects.toThrow('Jam selesai tidak boleh sama dengan jam masuk.');
        expect(prisma.category.create).not.toHaveBeenCalled();
    });

    it('mengubah aturan: nilai yang tidak dikirim dipertahankan dan dibandingkan dengan jam lama', async () => {
        const { service, prisma } = setup({ startTime: '08:00', endTime: '16:00' });

        await service.update('c1', { name: 'PST', shiftSize: 4 });
        expect(prisma.category.update).toHaveBeenCalledWith({
            where: { id: 'c1' },
            data: { name: 'PST', shiftSize: 4 },
        });

        // Jam masuk baru 17:00 melewati jam selesai lama (16:00).
        await expect(service.update('c1', { name: 'PST', startTime: '16:00' })).rejects.toThrow(
            'Jam selesai tidak boleh sama dengan jam masuk.',
        );
    });

    it('nama yang sudah dipakai kategori lain tetap ditolak', async () => {
        const { service, prisma } = setup();
        prisma.category.findFirst.mockResolvedValue({ id: 'c2' });

        await expect(service.update('c1', { name: 'Satpam', shiftSize: 3 })).rejects.toBeInstanceOf(
            ConflictException,
        );
    });
});