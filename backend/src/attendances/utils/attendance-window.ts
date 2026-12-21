import { AttendanceStatus } from '@prisma/client';
import { DEADLINE_AFTER_START_MINUTES, OPENS_BEFORE_START_MINUTES } from '../attendance.constants';

const MINUTE_MS = 60_000;
const WIT_OFFSET_MS = 9 * 60 * MINUTE_MS;

export interface AttendanceWindow {
    opensAt: Date;
    deadlineAt: Date;
}

export interface AllowedActions {
    canHadir: boolean;
    canIzin: boolean;
    message: string | null;
}

// "2026-12-07" + "08:00" (WIT) -> waktu absolut.
export function witInstant(date: string, time: string): Date {
    return new Date(`${date}T${time}:00+09:00`);
}

// Batas konfirmasi yang sedang berlaku. Bawaannya dari konstanta; SettingsService menyetelnya sesuai
// pengaturan admin setiap kali pengaturan dimuat.
let deadlineAfterStartMinutes = DEADLINE_AFTER_START_MINUTES;

export function configureWindow(config: { deadlineAfterStartMinutes: number }): void {
    deadlineAfterStartMinutes = config.deadlineAfterStartMinutes;
}

export function resetWindowConfig(): void {
    deadlineAfterStartMinutes = DEADLINE_AFTER_START_MINUTES;
}

// deadlineOverride: batas konfirmasi khusus (pengganti hasil plotting otomatis); kosong = aturan jadwal.
export function getWindow(
    date: string,
    startTime: string,
    deadlineOverride?: Date | null,
): AttendanceWindow {
    const start = witInstant(date, startTime).getTime();
    return {
        opensAt: new Date(start - OPENS_BEFORE_START_MINUTES * MINUTE_MS),
        deadlineAt: deadlineOverride ?? new Date(start + deadlineAfterStartMinutes * MINUTE_MS),
    };
}

export function isPastDeadline(
    date: string,
    startTime: string,
    now: Date,
    deadlineOverride?: Date | null,
): boolean {
    return now.getTime() >= getWindow(date, startTime, deadlineOverride).deadlineAt.getTime();
}

// Jam (HH.mm) menurut WIT.
export function formatWitTime(instant: Date): string {
    return new Date(instant.getTime() + WIT_OFFSET_MS).toISOString().slice(11, 16).replace(':', '.');
}

export function resolveActions(
    status: AttendanceStatus,
    date: string,
    startTime: string,
    now: Date,
    deadlineOverride?: Date | null,
): AllowedActions {
    if (status === AttendanceStatus.TIDAK_HADIR) {
        return {
            canHadir: false,
            canIzin: false,
            message: 'Batas konfirmasi sudah lewat, status Anda Tidak Hadir.',
        };
    }
    if (status !== AttendanceStatus.MENUNGGU) {
        return { canHadir: false, canIzin: false, message: 'Anda sudah mengonfirmasi jadwal ini.' };
    }

    const { opensAt, deadlineAt } = getWindow(date, startTime, deadlineOverride);
    if (now.getTime() >= deadlineAt.getTime()) {
        return { canHadir: false, canIzin: false, message: 'Batas konfirmasi sudah lewat.' };
    }

    const canHadir = now.getTime() >= opensAt.getTime();
    return {
        canHadir,
        canIzin: true,
        message: canHadir
            ? null
            : `Absen dibuka pukul ${formatWitTime(opensAt)} WIT pada hari jaga. Izin bisa diajukan kapan saja sebelum batas konfirmasi.`,
    };
}