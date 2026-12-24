import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { AttendanceStatus, Prisma, Role } from '@prisma/client';
import {
    currentPeriod,
    fromDbDate,
    isValidDateString,
    periodOf,
    periodRange,
    toDbDate,
    todayWit,
} from '../common/utils/date.util';
import { PrismaService } from '../prisma/prisma.service';
import { AddAssignmentDto } from './dto/add-assignment.dto';
import { QuerySchedulesDto } from './dto/query-schedules.dto';
import { ReplaceAssignmentDto } from './dto/replace-assignment.dto';
import { ResetScheduleDto } from './dto/reset-schedule.dto';
import { AssignmentRecord, assignmentSelect } from './schedules.select';
import { lateConfirmDeadline, timingSelect } from '../attendances/utils/attendance-window';

export interface ScheduleRow {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    status: AttendanceStatus;
    izinReason: string | null;
    replacement: { id: string; name: string } | null;
    // Penugasan ini hasil plotting otomatis (pengganti petugas yang tidak mengonfirmasi).
    autoPlotted: boolean;
    user: { id: string; name: string; phone: string; username: string };
    proof: { checkedInAt: Date } | null;
}

function toRow(record: AssignmentRecord): ScheduleRow {
    return {
        id: record.id,
        date: fromDbDate(record.schedule.date),
        startTime: record.schedule.startTime,
        endTime: record.schedule.endTime,
        status: record.status,
        izinReason: record.izinReason,
        replacement: record.replacement,
        autoPlotted: record.autoPlotted,
        user: record.user,
        proof: record.attendance,
    };
}

const PERIOD_CONFLICT_MESSAGE =
    'Petugas sudah memiliki jadwal jaga pada bulan ini. Centang "izinkan lebih dari 1 jaga" untuk tetap menjadwalkan.';

@Injectable()
export class SchedulesService {
    constructor(private readonly prisma: PrismaService) { }

    async list({ period = currentPeriod(), categoryId, search, page, limit }: QuerySchedulesDto) {
        const where: Prisma.ScheduleAssignmentWhereInput = {
            period,
            ...(categoryId ? { schedule: { categoryId } } : {}),
            ...(search ? { user: { name: { contains: search, mode: 'insensitive' } } } : {}),
        };

        const [records, total] = await this.prisma.$transaction([
            this.prisma.scheduleAssignment.findMany({
                where,
                select: assignmentSelect,
                orderBy: [{ schedule: { date: 'asc' } }, { user: { name: 'asc' } }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.scheduleAssignment.count({ where }),
        ]);

        return {
            period,
            items: records.map(toRow),
            meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
        };
    }

    async add(dto: AddAssignmentDto): Promise<ScheduleRow> {
        if (!isValidDateString(dto.date)) {
            throw new BadRequestException('Tanggal tidak valid.');
        }
        await this.requireActivePetugas(dto.userId, dto.categoryId);
        await this.assertNoSameDay(dto.userId, dto.date);

        // Aturan jadwal (jumlah petugas per hari dan jam) mengikuti kategori.
        const category = await this.prisma.category.findUnique({
            where: { id: dto.categoryId },
            select: { shiftSize: true, startTime: true, endTime: true, ...timingSelect },
        });
        if (!category) throw new NotFoundException('Kategori tidak ditemukan.');

        const scheduleKey = { date: toDbDate(dto.date), categoryId: dto.categoryId };
        const schedule = await this.prisma.schedule.findUnique({
            where: { date_categoryId: scheduleKey },
            select: { assignments: { select: { userId: true } } },
        });
        const assigned = schedule?.assignments ?? [];
        if (assigned.length >= category.shiftSize) {
            throw new ConflictException(`Tanggal tersebut sudah terisi ${category.shiftSize} petugas.`);
        }
        if (assigned.some((assignment) => assignment.userId === dto.userId)) {
            throw new ConflictException('Petugas sudah terdaftar pada tanggal tersebut.');
        }

        const period = periodOf(dto.date);
        if (!dto.force) await this.assertNotScheduledInPeriod(dto.userId, period);

        const created = await this.prisma.scheduleAssignment.create({
            data: {
                period,
                deadlineAt: lateConfirmDeadline(dto.date, category.startTime, new Date(), category) ?? undefined,
                user: { connect: { id: dto.userId } },
                schedule: {
                    connectOrCreate: {
                        where: { date_categoryId: scheduleKey },
                        create: {
                            ...scheduleKey,
                            startTime: category.startTime,
                            endTime: category.endTime,
                        },
                    },
                },
            },
            select: assignmentSelect,
        });
        return toRow(created);
    }

    async replace(id: string, dto: ReplaceAssignmentDto): Promise<ScheduleRow> {
        const current = await this.prisma.scheduleAssignment.findUnique({
            where: { id },
            select: {
                userId: true,
                period: true,
                scheduleId: true,
                schedule: { select: { categoryId: true, date: true, startTime: true, category: { select: timingSelect } } },
                attendance: { select: { id: true } },
            },
        });
        if (!current) throw new NotFoundException('Jadwal tidak ditemukan.');
        if (current.attendance) {
            throw new ConflictException(
                'Jadwal ini sudah memiliki bukti kehadiran dan tidak bisa diganti.',
            );
        }
        if (current.userId === dto.userId) {
            throw new BadRequestException('Petugas yang dipilih sama dengan petugas saat ini.');
        }
        await this.requireActivePetugas(dto.userId, current.schedule.categoryId);
        await this.assertNoSameDay(dto.userId, fromDbDate(current.schedule.date));

        const sameDay = await this.prisma.scheduleAssignment.findFirst({
            where: { scheduleId: current.scheduleId, userId: dto.userId },
            select: { id: true },
        });
        if (sameDay) throw new ConflictException('Petugas sudah terdaftar pada tanggal tersebut.');
        if (!dto.force) await this.assertNotScheduledInPeriod(dto.userId, current.period);

        // Petugas baru memulai dari status awal.
        const updated = await this.prisma.scheduleAssignment.update({
            where: { id },
            data: {
                userId: dto.userId,
                status: AttendanceStatus.MENUNGGU,
                confirmedAt: null,
                presenceConfirmedAt: null,
                deadlineAt: lateConfirmDeadline(fromDbDate(current.schedule.date), current.schedule.startTime, new Date(), current.schedule.category),
                izinReason: null,
                replacementId: null,
            },
            select: assignmentSelect,
        });
        return toRow(updated);
    }

    async remove(id: string): Promise<{ message: string }> {
        const current = await this.prisma.scheduleAssignment.findUnique({
            where: { id },
            select: { scheduleId: true, attendance: { select: { id: true } } },
        });
        if (!current) throw new NotFoundException('Jadwal tidak ditemukan.');
        if (current.attendance) {
            throw new ConflictException(
                'Jadwal ini sudah memiliki bukti kehadiran dan tidak bisa dihapus.',
            );
        }

        await this.prisma.$transaction(async (tx) => {
            await tx.scheduleAssignment.delete({ where: { id } });
            const remaining = await tx.scheduleAssignment.count({
                where: { scheduleId: current.scheduleId },
            });
            if (remaining === 0) await tx.schedule.delete({ where: { id: current.scheduleId } });
        });
        return { message: 'Jadwal berhasil dihapus.' };
    }

    // Mengosongkan jadwal bulan ini yang masih aman: mulai hari ini, belum dikonfirmasi, belum ada bukti hadir.
    async reset({ period, categoryId }: ResetScheduleDto) {
        const { start, end } = periodRange(period);
        const [removedAssignments, removedDays] = await this.prisma.$transaction([
            this.prisma.scheduleAssignment.deleteMany({
                where: {
                    period,
                    status: AttendanceStatus.MENUNGGU,
                    attendance: { is: null },
                    schedule: { date: { gte: toDbDate(todayWit()) }, categoryId },
                },
            }),
            this.prisma.schedule.deleteMany({
                where: { date: { gte: start, lte: end }, categoryId, assignments: { none: {} } },
            }),
        ]);
        return {
            period,
            removedAssignments: removedAssignments.count,
            removedDays: removedDays.count,
            message: `${removedAssignments.count} penugasan dihapus.`,
        };
    }

    private async requireActivePetugas(userId: string, categoryId: string): Promise<void> {
        const user = await this.prisma.user.findFirst({
            where: { id: userId, role: Role.PETUGAS },
            select: { isActive: true, categoryId: true },
        });
        if (!user) throw new NotFoundException('Petugas tidak ditemukan.');
        if (!user.isActive) throw new BadRequestException('Petugas tidak aktif.');
        if (user.categoryId !== categoryId) {
            throw new BadRequestException('Petugas bukan anggota kategori jadwal ini.');
        }
    }

    // Satu petugas tidak boleh punya dua jadwal pada tanggal yang sama (kategori mana pun).
    private async assertNoSameDay(userId: string, date: string): Promise<void> {
        const clash = await this.prisma.scheduleAssignment.count({
            where: { userId, schedule: { date: toDbDate(date) } },
        });
        if (clash > 0) {
            throw new ConflictException('Petugas sudah memiliki jadwal pada tanggal tersebut.');
        }
    }

    private async assertNotScheduledInPeriod(userId: string, period: string): Promise<void> {
        const existing = await this.prisma.scheduleAssignment.count({ where: { userId, period } });
        if (existing > 0) throw new ConflictException(PERIOD_CONFLICT_MESSAGE);
    }
}