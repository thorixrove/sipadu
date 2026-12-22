import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { Category } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CategoryDto } from './dto/category.dto';

export interface CategoryItem {
    id: string;
    name: string;
    petugasCount: number;
    // Aturan jadwal kategori ini. Berlaku untuk jadwal yang dibuat sesudah diubah;
    // jadwal yang sudah ada tidak berubah.
    shiftSize: number;
    startTime: string;
    endTime: string;
}

function toItem(row: Category, petugasCount: number): CategoryItem {
    return {
        id: row.id,
        name: row.name,
        petugasCount,
        shiftSize: row.shiftSize,
        startTime: row.startTime,
        endTime: row.endTime,
    };
}

@Injectable()
export class CategoriesService {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(): Promise<CategoryItem[]> {
        const rows = await this.prisma.category.findMany({
            orderBy: { name: 'asc' },
            include: { _count: { select: { users: true } } },
        });
        return rows.map((row) => toItem(row, row._count.users));
    }

    async create(dto: CategoryDto): Promise<CategoryItem> {
        await this.assertNameFree(dto.name);
        this.assertHours(dto.startTime ?? '08:00', dto.endTime ?? '16:00');
        const created = await this.prisma.category.create({ data: this.rulesOf(dto) });
        return toItem(created, 0);
    }

    async update(id: string, dto: CategoryDto): Promise<CategoryItem> {
        const current = await this.findOrThrow(id);
        await this.assertNameFree(dto.name, id);
        this.assertHours(dto.startTime ?? current.startTime, dto.endTime ?? current.endTime);
        const updated = await this.prisma.category.update({
            where: { id },
            data: this.rulesOf(dto),
        });
        return toItem(updated, current._count.users);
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

    // Hanya kolom yang diisi yang ikut disimpan (yang kosong memakai bawaan atau tetap seperti semula).
    private rulesOf(dto: CategoryDto) {
        return {
            name: dto.name,
            ...(dto.shiftSize !== undefined ? { shiftSize: dto.shiftSize } : {}),
            ...(dto.startTime !== undefined ? { startTime: dto.startTime } : {}),
            ...(dto.endTime !== undefined ? { endTime: dto.endTime } : {}),
        };
    }

    // Jam berformat HH:mm sehingga perbandingan teks sama dengan perbandingan waktu.
    private assertHours(startTime: string, endTime: string): void {
        if (endTime <= startTime) {
            throw new BadRequestException('Jam selesai harus setelah jam masuk.');
        }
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