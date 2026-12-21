// Kunci penyimpanan di tabel app_settings.
export const KEY_CONFIRM_DEADLINE = 'confirm_deadline_minutes';
export const KEY_REPLACEMENT_CONFIRM = 'replacement_confirm_minutes';
export const templateStorageKey = (key: string) => `template.${key}`;

// Batas nilai yang boleh diatur admin (menit).
export const TIMING_LIMITS = {
    confirmDeadline: { min: 30, max: 480 },
    replacementConfirm: { min: 10, max: 240 },
} as const;

// Pengaturan di-cache sebentar; perubahan dari proses lain terlihat paling lama setelah jeda ini.
export const SETTINGS_CACHE_TTL_MS = 60_000;