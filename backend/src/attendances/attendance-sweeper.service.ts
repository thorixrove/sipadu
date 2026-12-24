import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AttendanceStatus } from '@prisma/client';
import { ClockService } from '../common/clock/clock.service';
import { fromDbDate, toDbDate } from '../common/utils/date.util';
import { PrismaService } from '../prisma/prisma.service';
import { SWEEP_MIN_INTERVAL_MS } from './attendance.constants';
import { isPastDeadline, timingSelect } from './utils/attendance-window';
import { AttendancePlottingService } from './attendance-plotting.service';
import { SettingsService } from '../settings/settings.service';

// Jadwal yang tidak dikonfirmasi sampai batas waktu menjadi Tidak Hadir, lalu dicarikan pengganti
// secara otomatis (plotting) bila hari jaga masih berjalan.
@Injectable()
export class AttendanceSweeperService {
    private readonly logger = new Logger(AttendanceSweeperService.name);
    private lastRunAt = 0;

    constructor(
        private readonly prisma: PrismaService,
        private readonly clock: ClockService,
        private readonly plotting: AttendancePlottingService,
        private readonly settings: SettingsService
    ) { }

    @Cron(CronExpression.EVERY_5_MINUTES)
    async handleCron(): Promise<void> {
        await this.runSafely();
    }

    // Dipanggil di setiap permintaan (dibatasi 1x per menit) agar status tetap benar
    // walaupun server sempat tertidur dan penjadwal tidak berjalan.
    async sweepIfDue(): Promise<void> {
        if (this.clock.now().getTime() - this.lastRunAt < SWEEP_MIN_INTERVAL_MS) return;
        await this.runSafely();
    }

    async sweep(): Promise<number> {
        const now = this.clock.now();
        this.lastRunAt = now.getTime();

        const today = this.clock.todayWit();
        // Memuat ulang pengaturan waktu (bila diubah dari proses lain) sebelum menghitung batas konfirmasi.
        await this.settings.getTiming();
        const pending = await this.prisma.scheduleAssignment.findMany({
            where: {
                status: AttendanceStatus.MENUNGGU,
                schedule: { date: { lte: new Date(toDbDate(today).getTime() + 24 * 60 * 60 * 1000) } },
            },
            select: {
                id: true,
                userId: true,
                period: true,
                autoPlotted: true,
                deadlineAt: true,
                presenceConfirmedAt: true,
                user: { select: { name: true } },
                schedule: {
                    select: {
                        id: true,
                        date: true,
                        startTime: true,
                        endTime: true,
                        categoryId: true,
                        category: { select: { name: true, ...timingSelect } },
                    },
                },
            },
        });

        const overdue = pending.filter((item) =>
            isPastDeadline(
                fromDbDate(item.schedule.date),
                item.schedule.startTime,
                now,
                item.deadlineAt,
                item.presenceConfirmedAt !== null,
                item.schedule.category,
            ),
        );

        // Tiap penugasan diproses sendiri: ditandai Tidak Hadir, lalu dicarikan pengganti bila masih hari jaga.
        let processed = 0;
        for (const item of overdue) {
            try {
                await this.plotting.handle(item, now, today);
                processed += 1;
            } catch (error) {
                this.logger.error(
                    `Gagal memproses jadwal ${item.id} yang melewati batas konfirmasi.`,
                    error as Error,
                );
            }
        }
        if (processed > 0) this.logger.log(`${processed} jadwal tanpa konfirmasi diproses.`);
        return processed;
    }

    private async runSafely(): Promise<void> {
        try {
            await this.sweep();
        } catch (error) {
            this.logger.error('Gagal memproses jadwal yang melewati batas konfirmasi.', error as Error);
        }
    }
}