import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AttendanceStatus } from '@prisma/client';
import { ClockService } from '../common/clock/clock.service';
import { fromDbDate, toDbDate } from '../common/utils/date.util';
import { PrismaService } from '../prisma/prisma.service';
import { SWEEP_MIN_INTERVAL_MS } from './attendance.constants';
import { isPastDeadline } from './utils/attendance-window';

// Mengubah jadwal yang tidak dikonfirmasi sampai batas waktu menjadi Tidak Hadir.
@Injectable()
export class AttendanceSweeperService {
    private readonly logger = new Logger(AttendanceSweeperService.name);
    private lastRunAt = 0;

    constructor(
        private readonly prisma: PrismaService,
        private readonly clock: ClockService,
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

        const pending = await this.prisma.scheduleAssignment.findMany({
            where: {
                status: AttendanceStatus.MENUNGGU,
                schedule: { date: { lte: toDbDate(this.clock.todayWit()) } },
            },
            select: { id: true, schedule: { select: { date: true, startTime: true } } },
        });

        const overdue = pending
            .filter((item) =>
                isPastDeadline(fromDbDate(item.schedule.date), item.schedule.startTime, now),
            )
            .map((item) => item.id);
        if (overdue.length === 0) return 0;

        const result = await this.prisma.scheduleAssignment.updateMany({
            where: { id: { in: overdue }, status: AttendanceStatus.MENUNGGU },
            data: { status: AttendanceStatus.TIDAK_HADIR },
        });
        this.logger.log(`${result.count} jadwal diubah menjadi Tidak Hadir.`);
        return result.count;
    }

    private async runSafely(): Promise<void> {
        try {
            await this.sweep();
        } catch (error) {
            this.logger.error('Gagal memproses jadwal yang melewati batas konfirmasi.', error as Error);
        }
    }
}