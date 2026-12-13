export interface OutgoingMessage {
    kind: 'personal' | 'group';
    // Nomor WhatsApp (62...) untuk pesan pribadi, atau ID grup untuk pesan grup.
    to: string;
    text: string;
    // Versi aman untuk dicatat di log (misalnya password disamarkan). Bila kosong, memakai text.
    logText?: string;
}

// Kontrak penyedia pengiriman WhatsApp. Penyedia resmi (Cloud API) atau gateway
// dapat ditambahkan dengan mengimplementasikan kelas ini, tanpa mengubah logika notifikasi.
export abstract class WhatsAppProvider {
    abstract readonly name: string;
    // Melempar error bila pengiriman gagal.
    abstract send(message: OutgoingMessage): Promise<void>;
}