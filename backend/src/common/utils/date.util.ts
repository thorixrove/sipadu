export const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const WIT_OFFSET_MS = 9 * 60 * 60 * 1000;

// Tanggal diperlakukan sebagai tanggal kalender ("YYYY-MM-DD"), disimpan di database sebagai DATE.
export function isValidDateString(value: string): boolean {
    if (!DATE_PATTERN.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function toDbDate(dateString: string): Date {
    return new Date(`${dateString}T00:00:00.000Z`);
}

export function fromDbDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function periodOf(dateString: string): string {
    return dateString.slice(0, 7);
}

// Tanggal hari ini menurut Waktu Indonesia Timur (WIT, UTC+9).
export function todayWit(now: Date = new Date()): string {
    return new Date(now.getTime() + WIT_OFFSET_MS).toISOString().slice(0, 10);
}

export function currentPeriod(now: Date = new Date()): string {
    return periodOf(todayWit(now));
}

export function datesInPeriod(period: string): string[] {
    const [year, month] = period.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return Array.from({ length: daysInMonth }, (_, index) => {
        return `${period}-${String(index + 1).padStart(2, '0')}`;
    });
}

export function periodRange(period: string): { start: Date; end: Date } {
    const dates = datesInPeriod(period);
    return { start: toDbDate(dates[0]), end: toDbDate(dates[dates.length - 1]) };
}

export function isWeekend(dateString: string): boolean {
    const day = toDbDate(dateString).getUTCDay();
    return day === 0 || day === 6;
}