// Semua tanggal diperlakukan sebagai tanggal kalender "YYYY-MM-DD" menurut WIT (UTC+9).
const WIT_OFFSET_MS = 9 * 60 * 60 * 1000;

const longDateFormat = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
});
const shortDateFormat = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
});

function asUtc(date: string): Date {
    return new Date(`${date}T00:00:00.000Z`);
}

export function todayWit(now: Date = new Date()): string {
    return new Date(now.getTime() + WIT_OFFSET_MS).toISOString().slice(0, 10);
}

export function currentPeriod(now: Date = new Date()): string {
    return todayWit(now).slice(0, 7);
}

export function periodOf(date: string): string {
    return date.slice(0, 7);
}

export function shiftPeriod(period: string, months: number): string {
    const [year, month] = period.split('-').map(Number);
    const shifted = new Date(Date.UTC(year, month - 1 + months, 1));
    return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function datesInPeriod(period: string): string[] {
    const [year, month] = period.split('-').map(Number);
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return Array.from({ length: days }, (_, i) => `${period}-${String(i + 1).padStart(2, '0')}`);
}

export function isWeekend(date: string): boolean {
    const day = asUtc(date).getUTCDay();
    return day === 0 || day === 6;
}

export function formatDateLong(date: string): string {
    return longDateFormat.format(asUtc(date));
}

export function formatDateShort(date: string): string {
    return shortDateFormat.format(asUtc(date));
}

export function periodLabel(period: string): string {
    return monthFormat.format(asUtc(`${period}-01`));
}

export function dayOfMonth(date: string): number {
    return Number(date.slice(8, 10));
}

// 6281234567890 -> 081234567890
export function formatPhone(phone: string): string {
    return phone.startsWith('62') ? `0${phone.slice(2)}` : phone;
}

// Tanggal yang masih bisa dijadwalkan: mulai hari ini, bukan libur, dan hari kerja (kecuali diminta lain).
export function listWorkDates(
    period: string,
    excluded: ReadonlySet<string>,
    includeWeekends: boolean,
): string[] {
    const today = todayWit();
    return datesInPeriod(period).filter(
        (date) => date >= today && !excluded.has(date) && (includeWeekends || !isWeekend(date)),
    );
}

// 0 = Senin ... 6 = Minggu
export function weekdayIndexMondayFirst(date: string): number {
    return (asUtc(date).getUTCDay() + 6) % 7;
}

// Jam (HH.mm) menurut WIT dari waktu ISO.
export function formatTimeWit(iso: string): string {
    const shifted = new Date(new Date(iso).getTime() + WIT_OFFSET_MS);
    return shifted.toISOString().slice(11, 16).replace(':', '.');
}