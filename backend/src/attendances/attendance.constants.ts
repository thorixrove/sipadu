// Aturan waktu absensi. Ubah di sini bila kebijakan kantor berubah.

// Absen (foto + lokasi) dibuka sekian menit sebelum jam masuk, pada hari jaga.
export const OPENS_BEFORE_START_MINUTES = 60;

// NILAI BAWAAN. Admin bisa mengubahnya di menu Notifikasi > Pengaturan Pesan (disimpan di database).
// Batas konfirmasi (Hadir atau Izin): sekian menit setelah jam masuk. Ini sekaligus jam plotting otomatis:
// lewat batas tanpa konfirmasi, status menjadi Tidak Hadir dan sistem menunjuk pengganti. Jam yang tertulis di
// pesan WhatsApp dan di halaman petugas dihitung dari angka ini, jadi cukup mengubah di sini.
export const DEADLINE_AFTER_START_MINUTES = 180;

// NILAI BAWAAN (bisa diubah admin). Waktu konfirmasi untuk petugas pengganti hasil plotting otomatis (dihitung sejak ditunjuk).
export const REPLACEMENT_CONFIRM_MINUTES = 60;

// Konfirmasi (atau Izin) paling lambat sekian menit SEBELUM jam masuk.
export const CONFIRM_BEFORE_START_MINUTES = 180;

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const DEFAULT_OFFICE_RADIUS_METERS = 300;
export const SWEEP_MIN_INTERVAL_MS = 60_000;