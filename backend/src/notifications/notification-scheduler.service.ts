import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ClockService } from '../common/clock/clock.service';
import { fromDbDate, toDbDate } from '../common/utils/date.util';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';
import { PlanAssignment, planNotifications } from './notification-planner';
import { timingSelect } from '../attendances/utils/attendance-window';
import { SettingsService } from '../settings/settings.service';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface RunResult {
    planned: number;
    sent: number;
    failed: number;
}

// Setiap 5 menit: buat notifikasi yang sudah waktunya, lalu kirim antreannya.
// Perencanaan bersifat idempoten, jadi bila server sempat mati/tertidur, notifikasi menyusul
// pada putaran berikutnya (selama masih sebelum batas konfirmasi).
@Injectable()
export class NotificationSchedulerService {
    private readonly logger = new Logger(NotificationSchedulerService.name);
    private running = false;

    constructor(
        private readonly prisma: PrismaService,
        private readonly clock: ClockService,
        private readonly notifications: NotificationsService,
        private readonly config: ConfigService,
        private readonly settings: SettingsService,
    ) { }

    @Cron(CronExpression.EVERY_5_MINUTES)
    async handleCron(): Promise<void> {
        if (this.running) return;
        this.running = true;
        try {
            const result = await this.run();
            if (result.planned + result.sent + result.failed > 0) {
                this.logger.log(
                    `Notifikasi: ${result.planned} dibuat, ${result.sent} terkirim, ${result.failed} gagal.`,
                );
            }
        } catch (error) {
            this.logger.error('Gagal memproses notifikasi.', error as Error);
        } finally {
            this.running = false;
        }
    }

    async run(): Promise<RunResult> {
        const planned = await this.plan();
        const { sent, failed } = await this.notifications.dispatchPending();
        return { planned, sent, failed };
    }

    async plan(): Promise<number> {
        const now = this.clock.now();
        const today = this.clock.todayWit();
        const tomorrow = fromDbDate(new Date(toDbDate(today).getTime() + DAY_MS));

        const rows = await this.prisma.scheduleAssignment.findMany({
            where: { schedule: { date: { in: [toDbDate(today), toDbDate(tomorrow)] } } },
            select: {
                id: true,
                status: true,
                autoPlotted: true,
                deadlineAt: true,
                user: { select: { id: true, name: true, phone: true, isActive: true } },
                schedule: {
                    select: {
                        id: true,
                        date: true,
                        startTime: true,
                        endTime: true,
                        category: { select: { name: true, ...timingSelect } },
                    },
                },
            },
        });

        const assignments: PlanAssignment[] = rows.map((row) => ({
            id: row.id,
            userId: row.user.id,
            name: row.user.name,
            phone: row.user.phone,
            isActive: row.user.isActive,
            status: row.status,
            autoPlotted: row.autoPlotted,
            deadlineAt: row.deadlineAt,
            scheduleId: row.schedule.id,
            category: row.schedule.category.name,
            rules: row.schedule.category,
            date: fromDbDate(row.schedule.date),
            startTime: row.schedule.startTime,
            endTime: row.schedule.endTime,
        }));

        return this.notifications.enqueue(
            planNotifications({
                now,
                today,
                tomorrow,
                assignments,
                groupTarget: this.config.get<string>('WHATSAPP_GROUP_ID') || null,
                appUrl: this.config.getOrThrow<string>('FRONTEND_URL'),
                templates: await this.settings.getTemplates(),
            }),
        );
    }
}