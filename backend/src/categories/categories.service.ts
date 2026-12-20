import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CategoryDto } from './dto/category.dto';

export interface CategoryItem {
    id: string;
    name: string;
    petugasCount: number;
}

@Injectable()
export class CategoriesService {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(): Promise<CategoryItem[]> {
        const rows = await this.prisma.category.findMany({
            orderBy: { name: 'asc' },
            include: { _count: { select: { users: true } } },
        });
        return rows.map((row) => ({ id: row.id, name: row.name, petugasCount: row._count.users }));
    }

    async create(dto: CategoryDto): Promise<CategoryItem> {
        await this.assertNameFree(dto.name);
        const created = await this.prisma.category.create({ data: { name: dto.name } });
        return { id: created.id, name: created.name, petugasCount: 0 };
    }

    async update(id: string, dto: CategoryDto): Promise<CategoryItem> {
        const current = await this.findOrThrow(id);
        await this.assertNameFree(dto.name, id);
        const updated = await this.prisma.category.update({ where: { id }, data: { name: dto.name } });
        return { id: updated.id, name: updated.name, petugasCount: current._count.users };
    }

    async remove(id: string): Promise<{ message: string }> {
        const current = await this.findOrThrow(id);
        if (current._count.users > 0) {
            throw new ConflictException(
                `Kategori masih dipakai ${current._count.users} petugas. Pindahkan petugasnya dulu.`,
            );
        }
        if (current._count.schedules > 0) {
            throw new ConflictException('Kategori sudah memiliki jadwal dan tidak bisa dihapus.');
        }
        await this.prisma.category.delete({ where: { id } });
        return { message: 'Kategori berhasil dihapus.' };
    }

    private async findOrThrow(id: string) {
        const found = await this.prisma.category.findUnique({
            where: { id },
            include: { _count: { select: { users: true, schedules: true } } },
        });
        if (!found) throw new NotFoundException('Kategori tidak ditemukan.');
        return found;
    }

    // Nama kategori tidak boleh kembar, huruf besar/kecil dianggap sama.
    private async assertNameFree(name: string, excludeId?: string): Promise<void> {
        const conflict = await this.prisma.category.findFirst({
            where: {
                name: { equals: name, mode: 'insensitive' },
                ...(excludeId ? { id: { not: excludeId } } : {}),
            },
            select: { id: true },
        });
        if (conflict) throw new ConflictException('Nama kategori sudah ada.');
    }
}