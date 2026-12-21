import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClockService } from '../common/clock/clock.service';
import { NotificationSchedulerService } from './notification-scheduler.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { LogWhatsAppProvider } from './whatsapp/log-whatsapp.provider';
import { WhatsAppProvider } from './whatsapp/whatsapp.provider';
import { SettingsModule } from '../settings/settings.module';

// Memilih penyedia pengiriman dari WHATSAPP_PROVIDER. Saat ini hanya "log" (mode uji).
// Penyedia resmi (Cloud API) atau gateway ditambahkan sebagai kelas baru turunan WhatsAppProvider.
function createProvider(config: ConfigService): WhatsAppProvider {
    const name = config.get<string>('WHATSAPP_PROVIDER') ?? 'log';
    if (name === 'log') return new LogWhatsAppProvider();
    throw new Error(
        `WHATSAPP_PROVIDER="${name}" belum tersedia. Gunakan "log" sampai penyedia dipilih.`,
    );
}

@Module({
    imports: [SettingsModule],
    controllers: [NotificationsController],
    providers: [
        ClockService,
        NotificationsService,
        NotificationSchedulerService,
        { provide: WhatsAppProvider, inject: [ConfigService], useFactory: createProvider },
    ],
    exports: [NotificationsService],
})
export class NotificationsModule { }