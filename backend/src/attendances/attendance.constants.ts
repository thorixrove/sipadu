// Aturan waktu absensi. Ubah di sini bila kebijakan kantor berubah.

// Absen (foto + lokasi) dibuka sekian menit sebelum jam masuk, pada hari jaga.
export const OPENS_BEFORE_START_MINUTES = 60;

// Batas konfirmasi (Hadir atau Izin): sekian menit setelah jam masuk. Lewat batas, status otomatis Tidak Hadir.
export const DEADLINE_AFTER_START_MINUTES = 180;

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const DEFAULT_OFFICE_RADIUS_METERS = 300;
export const SWEEP_MIN_INTERVAL_MS = 60_000;