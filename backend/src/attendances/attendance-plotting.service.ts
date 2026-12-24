import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AttendanceStatus, NotificationType, Role } from '@prisma/client';
import { fromDbDate } from '../common/utils/date.util';
import {
    plottingAdminMessage,
    replacementAssignedMessage,
    type PlottingResult,
} from '../notifications/message-templates';
import { NewNotification } from '../notifications/notification-planner';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { shiftEndInstant, type TimingRules } from './utils/attendance-window';
import { pickReplacement } from './utils/replacement-picker';
import { ScheduleSwapService, type SwapResult } from './schedule-swap.service';


const MINUTE_MS = 60_000;

// Penugasan yang melewati batas konfirmasi tanpa konfirmasi apa pun.
export interface OverdueAssignment {
    id: string;
    userId: string;
    period: string;
    autoPlotted: boolean;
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

interface Chosen {
    id: string;
    name: string;
    phone: string;
}

type Outcome =
    | { kind: 'DITUNJUK'; replacement: Chosen; assignmentId: string; deadlineAt: Date }
    // Posisi ditukar dengan petugas yang belum berjaga (cara utama).
    | { kind: 'DITUKAR'; swap: Extract<SwapResult, { swapped: true }> }
    | { kind: 'TIDAK_ADA_KANDIDAT' }
    | { kind: 'PENGGANTI_TIDAK_KONFIRMASI' }
    // Hari jaga sudah lewat atau shift selesai: cukup ditandai Tidak Hadir.
    | { kind: 'TANPA_PLOTTING' };

// Plotting otomatis: petugas yang tidak mengonfirmasi sampai batas waktu ditandai Tidak Hadir,
// lalu sistem menunjuk satu pengganti acak dari kategori yang sama tanpa proses manual admin.
@Injectable()
export class AttendancePlottingService {
    private readonly logger = new Logger(AttendancePlottingService.name);
    private readonly appUrl: string;

    constructor(
        private readonly prisma: PrismaService,
        private readonly notifications: NotificationsService,
        private readonly settings: SettingsService,
        private readonly swapper: ScheduleSwapService,
        config: ConfigService,
    ) {
        this.appUrl = config.get<string>('FRONTEND_URL') ?? '';
    }

    async handle(
        item: OverdueAssignment,
        now: Date,
        today: string,
        random: () => number = Math.random,
    ): Promise<void> {
        const date = fromDbDate(item.schedule.date);
        const shiftEnd = shiftEndInstant(date, item.schedule.startTime, item.schedule.endTime);
        const { replacementConfirmMinutes } = await this.settings.getTiming();

        // Satu transaksi: tanda Tidak Hadir dan penugasan pengganti tersimpan bersamaan atau tidak sama sekali.
        const outcome = await this.prisma.$transaction(async (tx): Promise<Outcome | null> => {
            const marked = await tx.scheduleAssignment.updateMany({
                where: { id: item.id, status: AttendanceStatus.MENUNGGU },
                data: { status: AttendanceStatus.TIDAK_HADIR },
            });
            // Sudah diproses oleh proses lain (cron dan permintaan bisa berjalan bersamaan).
            if (marked.count === 0) return null;

            const overnight = item.schedule.endTime <= item.schedule.startTime;
            if ((date < today && !overnight) || now.getTime() >= shiftEnd.getTime()) return { kind: 'TANPA_PLOTTING' };
            // Hanya satu kali plotting per jadwal: pengganti yang juga tidak konfirmasi tidak diganti lagi.
            if (item.autoPlotted) return { kind: 'PENGGANTI_TIDAK_KONFIRMASI' };

            // Cara utama: tukar posisi dengan petugas yang belum berjaga (dipilih acak). Bila tidak ada yang
            // memenuhi syarat, di bawah ini dicarikan pengganti baru seperti sebelumnya.
            const swap = await this.swapper.swapInTransaction(tx, item, {
                now,
                today,
                replacementConfirmMinutes,
                random,
            });
            if (swap.swapped) return { kind: 'DITUKAR', swap };

            const candidates = await tx.user.findMany({
                where: {
                    role: Role.PETUGAS,
                    isActive: true,
                    categoryId: item.schedule.categoryId,
                    id: { not: item.userId },
                    // Yang sudah punya jadwal pada tanggal itu tidak dipilih (mencegah jadwal bentrok).
                    assignments: { none: { schedule: { date: item.schedule.date } } },
                },
                select: { id: true, name: true, phone: true },
            });
            if (candidates.length === 0) return { kind: 'TIDAK_ADA_KANDIDAT' };

            const duties = await tx.scheduleAssignment.groupBy({
                by: ['userId'],
                where: {
                    period: item.period,
                    userId: { in: candidates.map((candidate) => candidate.id) },
                    status: { not: AttendanceStatus.IZIN },
                },
                _count: { _all: true },
            });
            const dutyCount = new Map(duties.map((row) => [row.userId, row._count._all]));

            const chosenId = pickReplacement(
                candidates.map((candidate) => ({
                    id: candidate.id,
                    dutiesThisPeriod: dutyCount.get(candidate.id) ?? 0,
                })),
                random,
            );
            const replacement = candidates.find((candidate) => candidate.id === chosenId);
            if (!replacement) return { kind: 'TIDAK_ADA_KANDIDAT' };

            // Pengganti diberi waktu konfirmasi sendiri, paling lama sampai shift selesai.
            const deadlineAt = new Date(
                Math.min(now.getTime() + replacementConfirmMinutes * MINUTE_MS, shiftEnd.getTime()),
            );
            const created = await tx.scheduleAssignment.create({
                data: {
                    scheduleId: item.schedule.id,
                    userId: replacement.id,
                    period: item.period,
                    autoPlotted: true,
                    deadlineAt,
                },
                select: { id: true },
            });
            return { kind: 'DITUNJUK', replacement, assignmentId: created.id, deadlineAt };
        });

        if (!outcome || outcome.kind === 'TANPA_PLOTTING') return;
        if (outcome.kind === 'DITUKAR') {
            await this.swapper.notifySwap(item, outcome.swap, 'TIDAK_KONFIRMASI');
            return;
        }
        await this.notify(item, date, outcome);
    }

    private async notify(
        item: OverdueAssignment,
        date: string,
        outcome: Exclude<Outcome, { kind: 'TANPA_PLOTTING' | 'DITUKAR' }>,
    ): Promise<void> {
        try {
            const admins = await this.prisma.user.findMany({
                where: { role: Role.ADMIN, isActive: true },
                select: { id: true, phone: true },
            });
            const adminMessage = plottingAdminMessage(
                {
                    result: outcome.kind as PlottingResult,
                    petugas: item.user.name,
                    category: item.schedule.category.name,
                    date,
                    replacement: outcome.kind === 'DITUNJUK' ? outcome.replacement.name : null,
                    appUrl: this.appUrl,
                },
                await this.settings.getTemplate('PLOTTING_ADMIN'),
            );
            const items: NewNotification[] = admins.map((admin) => ({
                userId: admin.id,
                type: NotificationType.PLOTTING_ADMIN,
                target: admin.phone,
                message: adminMessage,
                dedupeKey: `plot:${item.id}:${admin.id}`,
            }));

            if (outcome.kind === 'DITUNJUK') {
                items.push({
                    userId: outcome.replacement.id,
                    type: NotificationType.JADWAL_PENGGANTI,
                    target: outcome.replacement.phone,
                    message: replacementAssignedMessage(
                        {
                            name: outcome.replacement.name,
                            original: item.user.name,
                            category: item.schedule.category.name,
                            date,
                            startTime: item.schedule.startTime,
                            endTime: item.schedule.endTime,
                            deadlineAt: outcome.deadlineAt,
                            appUrl: this.appUrl,
                        },
                        await this.settings.getTemplate('PENGGANTI'),
                    ),
                    dedupeKey: `pengganti:${outcome.assignmentId}`,
                });
            }
            await this.notifications.enqueue(items);
        } catch (error) {
            // Penunjukan sudah tersimpan; gagal membuat notifikasi tidak boleh membatalkannya.
            this.logger.error('Gagal membuat notifikasi plotting otomatis.', error as Error);
        }
    }
}