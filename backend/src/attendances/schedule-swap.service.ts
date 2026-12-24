import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AttendanceStatus, NotificationType, Prisma, Role } from '@prisma/client';
import { fromDbDate } from '../common/utils/date.util';
import {
    plottingAdminMessage,
    swapAbsenteeMessage,
    swapReplacementMessage,
    type SwapReason,
} from '../notifications/message-templates';
import { NewNotification } from '../notifications/notification-planner';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { getWindow, shiftEndInstant, type TimingRules } from './utils/attendance-window';
import { pickSwapPartner } from './utils/swap-picker';

const MINUTE_MS = 60_000;

// Penugasan petugas yang izin atau tidak hadir (tidak mengonfirmasi).
export interface AbsentAssignment {
    id: string;
    userId: string;
    period: string;
    // Usulan pengganti dari petugas yang izin; didahulukan bila memenuhi syarat tukar.
    replacementId?: string | null;
    user: { name: string };
    schedule: {
        id: string;
        date: Date;
        startTime: string;
        endTime: string;
        categoryId: string;
        category: { name: string } & TimingRules;
    };
}

export interface SwapContext {
    now: Date;
    today: string;
    // Waktu konfirmasi petugas pengganti bila tukar dilakukan pada hari jaga itu sendiri.
    replacementConfirmMinutes: number;
    random?: () => number;
}

interface Person {
    id: string;
    name: string;
    phone: string;
}

export type SwapResult =
    | { swapped: false }
    | {
        swapped: true;
        // Petugas yang izin atau tidak hadir (kini dijadwalkan di tanggal baru).
        absentee: Person;
        // Petugas yang belum berjaga (kini menggantikan di tanggal semula).
        replacement: Person;
        newAssignmentId: string;
        movedAssignmentId: string;
        // Jadwal baru milik petugas yang izin atau tidak hadir.
        moved: { date: string; startTime: string; endTime: string };
        // Batas konfirmasi khusus pengganti; null bila tanggalnya masih jauh (aturan biasa berlaku).
        deadlineAt: Date | null;
    };

// Pertukaran posisi jaga: petugas yang izin atau tidak hadir ditukar dengan petugas lain yang BELUM berjaga
// pada periode (bulan) yang sama, dipilih acak. Pengganti mengambil tanggal petugas yang absen, dan petugas
// yang absen mengambil tanggal jaga pengganti yang lebih akhir.
@Injectable()
export class ScheduleSwapService {
    private readonly logger = new Logger(ScheduleSwapService.name);
    private readonly appUrl: string;

    constructor(
        private readonly prisma: PrismaService,
        private readonly notifications: NotificationsService,
        private readonly settings: SettingsService,
        config: ConfigService,
    ) {
        this.appUrl = config.get<string>('FRONTEND_URL') ?? '';
    }

    // Dipanggil di dalam transaksi pemanggil agar penandaan status dan pertukaran tersimpan bersamaan.
    async swapInTransaction(
        tx: Prisma.TransactionClient,
        absent: AbsentAssignment,
        ctx: SwapContext,
    ): Promise<SwapResult> {
        const date = fromDbDate(absent.schedule.date);
        // Tukar hanya untuk hari ini atau mendatang, dan hanya selama shift belum selesai.
        const shiftEnd = shiftEndInstant(date, absent.schedule.startTime, absent.schedule.endTime);
        const overnight = absent.schedule.endTime <= absent.schedule.startTime;
        if ((date < ctx.today && !overnight) || ctx.now.getTime() >= shiftEnd.getTime()) return { swapped: false };

        const rows = await tx.scheduleAssignment.findMany({
            where: {
                status: AttendanceStatus.MENUNGGU,
                period: absent.period,
                schedule: {
                    categoryId: absent.schedule.categoryId,
                    // Posisi jaga milik pengganti harus di belakang tanggal petugas yang absen.
                    date: { gt: absent.schedule.date },
                    // Petugas yang absen tidak boleh sudah ada di jadwal itu (satu orang satu kali per jadwal).
                    assignments: { none: { userId: absent.userId } },
                },
                user: {
                    role: Role.PETUGAS,
                    isActive: true,
                    id: { not: absent.userId },
                    assignments: {
                        none: {
                            OR: [
                                // Belum punya jadwal pada tanggal petugas yang absen (mencegah bentrok).
                                { schedule: { date: absent.schedule.date } },
                                // Belum menjaga: tidak pernah hadir pada periode ini.
                                { period: absent.period, status: AttendanceStatus.HADIR },
                            ],
                        },
                    },
                },
            },
            select: {
                id: true,
                userId: true,
                user: { select: { name: true, phone: true } },
                schedule: { select: { id: true, date: true, startTime: true, endTime: true } },
            },
        });

        const chosen = pickSwapPartner(
            rows.map((row) => ({
                userId: row.userId,
                assignmentId: row.id,
                date: fromDbDate(row.schedule.date),
            })),
            absent.replacementId ?? null,
            ctx.random,
        );
        const row = chosen ? rows.find((candidate) => candidate.id === chosen.assignmentId) : undefined;
        if (!row) return { swapped: false };

        const absentee = await tx.user.findUniqueOrThrow({
            where: { id: absent.userId },
            select: { id: true, name: true, phone: true },
        });

        // Pengganti keluar dari tanggal lamanya, lalu masuk ke tanggal petugas yang absen; petugas yang absen
        // masuk ke tanggal lama pengganti. Penugasan dibuat baru agar pengingatnya juga baru.
        await tx.scheduleAssignment.delete({ where: { id: row.id } });

        const deadlineAt =
            date === ctx.today || ctx.now >= getWindow(date, absent.schedule.startTime, null, absent.schedule.category).confirmBy
                ? new Date(Math.min(ctx.now.getTime() + ctx.replacementConfirmMinutes * MINUTE_MS, shiftEnd.getTime()))
                : null;
        const created = await tx.scheduleAssignment.create({
            data: {
                scheduleId: absent.schedule.id,
                userId: row.userId,
                period: absent.period,
                autoPlotted: true,
                deadlineAt,
            },
            select: { id: true },
        });
        const moved = await tx.scheduleAssignment.create({
            data: {
                scheduleId: row.schedule.id,
                userId: absent.userId,
                period: absent.period,
                autoPlotted: true,
            },
            select: { id: true },
        });

        return {
            swapped: true,
            absentee,
            replacement: { id: row.userId, name: row.user.name, phone: row.user.phone },
            newAssignmentId: created.id,
            movedAssignmentId: moved.id,
            moved: {
                date: fromDbDate(row.schedule.date),
                startTime: row.schedule.startTime,
                endTime: row.schedule.endTime,
            },
            deadlineAt,
        };
    }

    // Memberi tahu pengganti, petugas yang absen, dan admin. Gagal membuat notifikasi tidak membatalkan pertukaran.
    async notifySwap(
        absent: AbsentAssignment,
        swap: Extract<SwapResult, { swapped: true }>,
        reason: SwapReason,
    ): Promise<void> {
        try {
            const date = fromDbDate(absent.schedule.date);
            const category = absent.schedule.category.name;
            const [adminTemplate, replacementTemplate, absenteeTemplate] = await Promise.all([
                this.settings.getTemplate('PLOTTING_ADMIN'),
                this.settings.getTemplate('TUKAR_PENGGANTI'),
                this.settings.getTemplate('TUKAR_PETUGAS'),
            ]);
            const admins = await this.prisma.user.findMany({
                where: { role: Role.ADMIN, isActive: true },
                select: { id: true, phone: true },
            });

            const adminMessage = plottingAdminMessage(
                {
                    result: 'DITUKAR',
                    reason,
                    petugas: swap.absentee.name,
                    category,
                    date,
                    replacement: swap.replacement.name,
                    movedDate: swap.moved.date,
                    appUrl: this.appUrl,
                },
                adminTemplate,
            );
            const items: NewNotification[] = admins.map((admin) => ({
                userId: admin.id,
                type: NotificationType.PLOTTING_ADMIN,
                target: admin.phone,
                message: adminMessage,
                dedupeKey: `plot:${absent.id}:${admin.id}`,
            }));

            items.push({
                userId: swap.replacement.id,
                type: NotificationType.JADWAL_PENGGANTI,
                target: swap.replacement.phone,
                message: swapReplacementMessage(
                    {
                        name: swap.replacement.name,
                        original: swap.absentee.name,
                        category,
                        date,
                        startTime: absent.schedule.startTime,
                        endTime: absent.schedule.endTime,
                        movedDate: swap.moved.date,
                        deadlineAt:
                            swap.deadlineAt ?? getWindow(date, absent.schedule.startTime, null, absent.schedule.category).confirmBy,
                        appUrl: this.appUrl,
                    },
                    replacementTemplate,
                ),
                dedupeKey: `tukar-y:${swap.newAssignmentId}`,
            });
            items.push({
                userId: swap.absentee.id,
                type: NotificationType.JADWAL_TUKAR,
                target: swap.absentee.phone,
                message: swapAbsenteeMessage(
                    {
                        name: swap.absentee.name,
                        reason,
                        category,
                        date,
                        replacement: swap.replacement.name,
                        movedDate: swap.moved.date,
                        movedStartTime: swap.moved.startTime,
                        movedEndTime: swap.moved.endTime,
                        appUrl: this.appUrl,
                    },
                    absenteeTemplate,
                ),
                dedupeKey: `tukar-x:${swap.movedAssignmentId}`,
            });

            await this.notifications.enqueue(items);
        } catch (error) {
            this.logger.error('Gagal membuat notifikasi tukar jadwal.', error as Error);
        }
    }
}