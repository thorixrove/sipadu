// Aturan pengiriman notifikasi. Ubah di sini bila kebijakan kantor berubah.

// Waktu kirim (WIT, format HH:mm).
// Bawaan: pesan hari-H (pribadi + grup) dikirim sekian menit sebelum jam masuk.
export const REMIND_BEFORE_START_MINUTES = 240;
// Pengingat "besok" (pribadi) mulai dikirim pukul ini pada H-1.
export const TOMORROW_REMINDER_TIME = '16:00';

// Pengiriman yang gagal dicoba ulang sampai sekian kali, dengan jeda bertambah (percobaan ke-n: n x 5 menit).
export const MAX_ATTEMPTS = 3;
export const RETRY_BACKOFF_MINUTES = 5;

// Jumlah pesan yang diproses sekali jalan.
export const DISPATCH_BATCH_SIZE = 50;

// Jeda antar pesan saat pengiriman massal di latar belakang (milidetik).
export const BULK_SEND_INTERVAL_MS = 1000;