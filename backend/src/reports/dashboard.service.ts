import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceStatus, Role } from '@prisma/client';
import { ClockService } from '../common/clock/clock.service';
import { isValidDateString, periodOf, toDbDate } from '../common/utils/date.util';
import { PrismaService } from '../prisma/prisma.service';

export interface StatusCounts {
    total: number;
    hadir: number;
    izin: number;
    tidakHadir: number;
    menunggu: number;
}

export function emptyCounts(): StatusCounts {
    return { total: 0, hadir: 0, izin: 0, tidakHadir: 0, menunggu: 0 };
}

export function addToCounts(counts: StatusCounts, status: AttendanceStatus, amount: number): void {
    counts.total += amount;
    if (status === AttendanceStatus.HADIR) counts.hadir += amount;
    else if (status === AttendanceStatus.IZIN) counts.izin += amount;
    else if (status === AttendanceStatus.TIDAK_HADIR) counts.tidakHadir += amount;
    else counts.menunggu += amount;
}

@Injectable()
export class DashboardService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly clock: ClockService,
    ) { }

    async getDashboard(date?: string, categoryId?: string) {
        const today = this.clock.todayWit();
        const day = date ?? today;
        if (!isValidDateString(day)) throw new BadRequestException('Tanggal tidak valid.');
        const period = periodOf(today);
        // Bila kategori dipilih, semua angka dan daftar hanya untuk kategori itu.
        const inCategory = categoryId ? { categoryId } : {};

        const [activePetugas, groups, rows] = await Promise.all([
            this.prisma.user.count({ where: { role: Role.PETUGAS, isActive: true, ...inCategory } }),
            this.prisma.scheduleAssignment.groupBy({
                by: ['status'],
                where: { period, ...(categoryId ? { schedule: { categoryId } } : {}) },
                _count: { _all: true },
            }),
            this.prisma.scheduleAssignment.findMany({
                where: { schedule: { date: toDbDate(day), ...inCategory } },
                orderBy: { user: { name: 'asc' } },
                select: {
                    id: true,
                    status: true,
                    user: { select: { name: true, phone: true } },
                    schedule: { select: { category: { select: { name: true } } } },
                    attendance: { select: { checkedInAt: true } },
                },
            }),
        ]);

        const month = emptyCounts();
        for (const group of groups) addToCounts(month, group.status, group._count._all);

        return {
            period,
            date: day,
            totals: { activePetugas, ...month },
            items: rows.map((row) => ({
                id: row.id,
                name: row.user.name,
                phone: row.user.phone,
                category: row.schedule.category.name,
                status: row.status,
                checkedInAt: row.attendance?.checkedInAt ?? null,
            })),
        };
    }

    // Kalender satu petugas pada satu bulan (untuk halaman detail Rekap Jadwal).
    async getPetugasCalendar(userId: string, period?: string) {
        const user = await this.prisma.user.findFirst({
            where: { id: userId, role: Role.PETUGAS },
            select: { id: true, name: true, phone: true },
        });
        if (!user) throw new NotFoundException('Petugas tidak ditemukan.');

        const target = period ?? periodOf(this.clock.todayWit());
        const assignments = await this.prisma.scheduleAssignment.findMany({
            where: { userId, period: target },
            orderBy: { schedule: { date: 'asc' } },
            select: {
                id: true,
                status: true,
                schedule: { select: { date: true } },
                attendance: { select: { checkedInAt: true } },
            },
        });

        const summary = emptyCounts();
        for (const assignment of assignments) addToCounts(summary, assignment.status, 1);

        return {
            user,
            period: target,
            summary,
            days: assignments.map((assignment) => ({
                assignmentId: assignment.id,
                date: assignment.schedule.date.toISOString().slice(0, 10),
                status: assignment.status,
                checkedInAt: assignment.attendance?.checkedInAt ?? null,
            })),
        };
    }
}