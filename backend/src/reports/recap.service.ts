import { Injectable } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { ClockService } from '../common/clock/clock.service';
import { PrismaService } from '../prisma/prisma.service';
import { addToCounts, emptyCounts, StatusCounts } from './dashboard.service';
import { ExportQueryDto } from './dto/export-query.dto';
import { RecapQueryDto } from './dto/recap-query.dto';
import { ReportRange, resolveRange } from './utils/report-range';

export interface RecapRow extends StatusCounts {
    userId: string;
    name: string;
    phone: string;
    category: string | null;
}

@Injectable()
export class RecapService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly clock: ClockService,
    ) { }

    // Mengisi tahun/bulan/triwulan yang kosong dengan nilai saat ini lalu menghitung rentangnya.
    rangeFor(query: ExportQueryDto): ReportRange {
        const today = this.clock.todayWit();
        const year = query.year ?? Number(today.slice(0, 4));
        const month = query.month ?? Number(today.slice(5, 7));
        const quarter = query.quarter ?? Math.ceil(month / 3);
        return resolveRange({ scope: query.scope, year, month, quarter });
    }

    async recap(query: RecapQueryDto) {
        const range = this.rangeFor(query);
        const { rows, total } = await this.loadRows(range, query, {
            skip: (query.page - 1) * query.limit,
            take: query.limit,
        });

        return {
            scope: query.scope,
            label: range.label,
            range: { from: range.from, to: range.to },
            items: rows,
            meta: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    // Petugas yang tampil: yang aktif, ditambah yang sudah nonaktif tetapi punya jadwal pada rentang itu.
    async loadRows(
        range: ReportRange,
        filter: { search?: string; categoryId?: string },
        paging?: { skip: number; take: number },
    ): Promise<{ rows: RecapRow[]; total: number }> {
        const { search, categoryId } = filter;
        const inRange = { period: { gte: range.from, lte: range.to } };
        const conditions: Prisma.UserWhereInput[] = [
            { OR: [{ isActive: true }, { assignments: { some: inRange } }] },
        ];
        if (search) {
            conditions.push({
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { username: { contains: search } },
                    { phone: { contains: search } },
                ],
            });
        }
        if (categoryId) conditions.push({ categoryId });
        const where: Prisma.UserWhereInput = { role: Role.PETUGAS, AND: conditions };

        const [users, total] = await this.prisma.$transaction([
            this.prisma.user.findMany({
                where,
                select: { id: true, name: true, phone: true, category: { select: { name: true } } },
                orderBy: { name: 'asc' },
                ...(paging ?? {}),
            }),
            this.prisma.user.count({ where }),
        ]);

        const groups = await this.prisma.scheduleAssignment.groupBy({
            by: ['userId', 'status'],
            where: { userId: { in: users.map((user) => user.id) }, ...inRange },
            _count: { _all: true },
        });

        const counts = new Map<string, StatusCounts>();
        for (const group of groups) {
            const current = counts.get(group.userId) ?? emptyCounts();
            addToCounts(current, group.status, group._count._all);
            counts.set(group.userId, current);
        }

        return {
            total,
            rows: users.map((user) => ({
                userId: user.id,
                name: user.name,
                phone: user.phone,
                category: user.category?.name ?? null,
                ...(counts.get(user.id) ?? emptyCounts()),
            })),
        };
    }
}