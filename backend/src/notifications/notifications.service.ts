import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationStatus, NotificationType, Prisma } from '@prisma/client';
import { ClockService } from '../common/clock/clock.service';
import { PrismaService } from '../prisma/prisma.service';
import { initialPasswordMessage, PASSWORD_MASK } from './message-templates';
import {
    BULK_SEND_INTERVAL_MS,
    DISPATCH_BATCH_SIZE,
    MAX_ATTEMPTS,
    RETRY_BACKOFF_MINUTES,
} from './notification.constants';
import { NewNotification } from './notification-planner';
import { QueryNotificationsDto } from './dto/query-notifications.dto';
import { WhatsAppProvider } from './whatsapp/whatsapp.provider';
import { SettingsService } from '../settings/settings.service';

export interface PasswordRecipient {
    userId: string | null;
    name: string;
    username: string;
    phone: string;
    password: string;
}

export type PasswordDelivery = 'TERKIRIM' | 'GAGAL';

const MINUTE_MS = 60_000;

function errorText(error: unknown): string {
    const text = error instanceof Error ? error.message : String(error);
    return text.slice(0, 500);
}

@Injectable()
export class NotificationsService {
    private readonly logger = new Logger(NotificationsService.name);
    private dispatching = false;

    constructor(
        private readonly prisma: PrismaService,
        private readonly provider: WhatsAppProvider,
        private readonly clock: ClockService,
        private readonly config: ConfigService,
        private readonly settings: SettingsService,
    ) { }

    // Menyimpan notifikasi ke antrean. Notifikasi dengan dedupeKey yang sudah ada dilewati.
    async enqueue(items: NewNotification[]): Promise<number> {
        if (items.length === 0) return 0;

        const existing = await this.prisma.notificationLog.findMany({
            where: { dedupeKey: { in: items.map((item) => item.dedupeKey) } },
            select: { dedupeKey: true },
        });
        const known = new Set(existing.map((row) => row.dedupeKey));
        const fresh = items.filter((item) => !known.has(item.dedupeKey));
        if (fresh.length === 0) return 0;

        // skipDuplicates + kolom unik: aman walaupun dua proses menyimpan bersamaan.
        const result = await this.prisma.notificationLog.createMany({
            data: fresh.map((item) => ({
                userId: item.userId,
                type: item.type,
                target: item.target,
                message: item.message,
                dedupeKey: item.dedupeKey,
            })),
            skipDuplicates: true,
        });
        return result.count;
    }

    // Mengirim antrean yang sudah jatuh tempo. Yang gagal dicoba ulang dengan jeda bertambah.
    async dispatchPending(): Promise<{ sent: number; failed: number }> {
        if (this.dispatching) return { sent: 0, failed: 0 };
        this.dispatching = true;

        try {
            const now = this.clock.now();
            const due = await this.prisma.notificationLog.findMany({
                where: {
                    status: NotificationStatus.PENDING,
                    OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
                },
                orderBy: { createdAt: 'asc' },
                take: DISPATCH_BATCH_SIZE,
                select: { id: true, type: true, target: true, message: true, attempts: true },
            });

            let sent = 0;
            let failed = 0;
            for (const item of due) {
                if (await this.deliver(item, now)) sent += 1;
                else failed += 1;
            }
            return { sent, failed };
        } finally {
            this.dispatching = false;
        }
    }

    // Password awal tidak pernah disimpan di database: pesan dikirim langsung dari memori,
    // sedangkan catatan di log hanya memuat versi dengan password disamarkan.
    async sendInitialPassword(recipient: PasswordRecipient): Promise<PasswordDelivery> {
        const appUrl = this.config.getOrThrow<string>('FRONTEND_URL');
        const template = await this.settings.getTemplate('PASSWORD_AWAL');
        const text = initialPasswordMessage({ ...recipient, appUrl }, template);
        const logText = initialPasswordMessage(
            { ...recipient, password: PASSWORD_MASK, appUrl },
            template,
        );
        const now = this.clock.now();

        const log = await this.prisma.notificationLog.create({
            data: {
                userId: recipient.userId,
                type: NotificationType.PASSWORD_AWAL,
                target: recipient.phone,
                message: logText,
                attempts: 1,
            },
            select: { id: true },
        });

        try {
            await this.provider.send({ kind: 'personal', to: recipient.phone, text, logText });
            await this.prisma.notificationLog.update({
                where: { id: log.id },
                data: { status: NotificationStatus.SENT, sentAt: now },
            });
            return 'TERKIRIM';
        } catch (error) {
            await this.prisma.notificationLog.update({
                where: { id: log.id },
                data: { status: NotificationStatus.FAILED, error: errorText(error) },
            });
            return 'GAGAL';
        }
    }

    // Pengiriman massal di latar belakang (misalnya setelah impor Excel), berjeda agar tidak membanjiri penyedia.
    async sendInitialPasswords(recipients: PasswordRecipient[]): Promise<void> {
        for (const [index, recipient] of recipients.entries()) {
            if (index > 0) await new Promise((resolve) => setTimeout(resolve, BULK_SEND_INTERVAL_MS));
            try {
                await this.sendInitialPassword(recipient);
            } catch (error) {
                this.logger.error(
                    `Gagal memproses password awal untuk ${recipient.username}: ${errorText(error)}`,
                );
            }
        }
    }

    async list({ status, type, page, limit }: QueryNotificationsDto) {
        const where: Prisma.NotificationLogWhereInput = {
            ...(status ? { status } : {}),
            ...(type ? { type } : {}),
        };

        const [items, total] = await this.prisma.$transaction([
            this.prisma.notificationLog.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: (page - 1) * limit,
                take: limit,
                select: {
                    id: true,
                    type: true,
                    target: true,
                    message: true,
                    status: true,
                    attempts: true,
                    error: true,
                    createdAt: true,
                    sentAt: true,
                    user: { select: { name: true } },
                },
            }),
            this.prisma.notificationLog.count({ where }),
        ]);

        return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    }

    async status() {
        const [pending, failed] = await Promise.all([
            this.prisma.notificationLog.count({ where: { status: NotificationStatus.PENDING } }),
            this.prisma.notificationLog.count({ where: { status: NotificationStatus.FAILED } }),
        ]);
        return {
            provider: this.provider.name,
            groupConfigured: Boolean(this.config.get<string>('WHATSAPP_GROUP_ID')),
            pending,
            failed,
        };
    }

    // Mengembalikan pesan yang gagal ke antrean (percobaan dimulai dari nol).
    async retry(id: string) {
        const log = await this.prisma.notificationLog.findUnique({
            where: { id },
            select: { status: true, type: true },
        });
        if (!log) throw new NotFoundException('Notifikasi tidak ditemukan.');
        if (log.status !== NotificationStatus.FAILED) {
            throw new BadRequestException('Hanya notifikasi yang gagal yang bisa dikirim ulang.');
        }
        if (log.type === NotificationType.PASSWORD_AWAL) {
            throw new BadRequestException(
                'Pesan password awal tidak bisa dikirim ulang karena passwordnya tidak disimpan. Gunakan Reset Password untuk membuat password baru.',
            );
        }

        await this.prisma.notificationLog.update({
            where: { id },
            data: { status: NotificationStatus.PENDING, attempts: 0, nextAttemptAt: null, error: null },
        });
        return { message: 'Notifikasi dimasukkan kembali ke antrean.' };
    }

    private async deliver(
        item: { id: string; type: NotificationType; target: string; message: string; attempts: number },
        now: Date,
    ): Promise<boolean> {
        const attempts = item.attempts + 1;
        try {
            await this.provider.send({
                kind: item.type === NotificationType.JADWAL_GRUP ? 'group' : 'personal',
                to: item.target,
                text: item.message,
            });
            await this.prisma.notificationLog.update({
                where: { id: item.id },
                data: {
                    status: NotificationStatus.SENT,
                    sentAt: now,
                    attempts,
                    error: null,
                    nextAttemptAt: null,
                },
            });
            return true;
        } catch (error) {
            const final = attempts >= MAX_ATTEMPTS;
            await this.prisma.notificationLog.update({
                where: { id: item.id },
                data: {
                    status: final ? NotificationStatus.FAILED : NotificationStatus.PENDING,
                    attempts,
                    error: errorText(error),
                    nextAttemptAt: final
                        ? null
                        : new Date(now.getTime() + attempts * RETRY_BACKOFF_MINUTES * MINUTE_MS),
                },
            });
            return false;
        }
    }
}