import { Logger } from '@nestjs/common';
import { OutgoingMessage, WhatsAppProvider } from './whatsapp.provider';

// Mode uji: pesan hanya dicatat di log server, tidak ada yang dikirim ke WhatsApp.
export class LogWhatsAppProvider extends WhatsAppProvider {
    readonly name = 'log';
    private readonly logger = new Logger('WhatsApp');

    send(message: OutgoingMessage): Promise<void> {
        const target = message.kind === 'group' ? 'grup' : 'pribadi';
        this.logger.log(
            `[mode uji, tidak dikirim] ${target} -> ${message.to}\n${message.logText ?? message.text}`,
        );
        return Promise.resolve();
    }
}