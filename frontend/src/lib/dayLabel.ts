import { formatDateLong, todayWit } from './date';

const DAY_MS = 24 * 60 * 60 * 1000;

// "HARI INI", "BESOK", atau tanggal lengkap.
export function relativeDayLabel(date: string): string {
    const diffDays = Math.round(
        (new Date(`${date}T00:00:00Z`).getTime() - new Date(`${todayWit()}T00:00:00Z`).getTime()) /
        DAY_MS,
    );
    if (diffDays === 0) return 'HARI INI';
    if (diffDays === 1) return 'BESOK';
    return formatDateLong(date);
}