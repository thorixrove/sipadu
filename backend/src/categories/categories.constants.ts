// Batas jumlah petugas per hari yang boleh diatur untuk satu kategori.
export const SHIFT_SIZE_LIMITS = { min: 1, max: 10 } as const;

// Jam berformat HH:mm (24 jam), contoh 08:00.
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;