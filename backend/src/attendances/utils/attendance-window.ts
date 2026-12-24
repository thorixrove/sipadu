import { AttendanceStatus } from '@prisma/client';
import {
    CONFIRM_BEFORE_START_MINUTES,
    DEADLINE_AFTER_START_MINUTES,
    OPENS_BEFORE_START_MINUTES,
    REPLACEMENT_CONFIRM_MINUTES,
} from '../attendance.constants';

const MINUTE_MS = 60_000;
const WIT_OFFSET_MS = 9 * 60 * MINUTE_MS;

export interface AttendanceWindow {
    opensAt: Date;
    // Batas konfirmasi atau izin.
    confirmBy: Date;
    // Batas absen HADIR.
    deadlineAt: Date;
}

// Aturan waktu satu kategori (menit, relatif terhadap jam masuk). Kosong = nilai bawaan.
export interface TimingRules {
    confirmBeforeMinutes?: number;
    opensBeforeMinutes?: number;
    deadlineAfterMinutes?: number;
    remindBeforeMinutes?: number;
}

export const timingSelect = {
    confirmBeforeMinutes: true,
    opensBeforeMinutes: true,
    deadlineAfterMinutes: true,
    remindBeforeMinutes: true,
} as const;

// Jam selesai yang lebih kecil dari jam masuk berarti shift selesai keesokan harinya.
export function shiftEndInstant(date: string, startTime: string, endTime: string): Date {
    const nextDay = endTime <= startTime ? 24 * 60 * MINUTE_MS : 0;
    return new Date(witInstant(date, endTime).getTime() + nextDay);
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
    rules: TimingRules = {},
): AttendanceWindow {
    const start = witInstant(date, startTime).getTime();
    const normalDeadline = start + (rules.deadlineAfterMinutes ?? deadlineAfterStartMinutes) * MINUTE_MS;
    return {
        opensAt: new Date(start - (rules.opensBeforeMinutes ?? OPENS_BEFORE_START_MINUTES) * MINUTE_MS),
        confirmBy: deadlineOverride ?? new Date(start - (rules.confirmBeforeMinutes ?? CONFIRM_BEFORE_START_MINUTES) * MINUTE_MS),
        // Pengganti yang ditunjuk terlambat tetap punya waktu absen sampai batas khususnya.
        deadlineAt: new Date(Math.max(normalDeadline, deadlineOverride?.getTime() ?? 0)),
    };
}

// Petugas yang ditambahkan admin pada hari jaga setelah batas konfirmasi diberi batas khusus,
// agar tidak langsung dinyatakan Tidak Hadir.
export function lateConfirmDeadline(date: string, startTime: string, now: Date = new Date(), rules: TimingRules = {}): Date | null {
    const today = new Date(now.getTime() + WIT_OFFSET_MS).toISOString().slice(0, 10);
    if (date < today || now < getWindow(date, startTime, null, rules).confirmBy) return null;
    return new Date(now.getTime() + REPLACEMENT_CONFIRM_MINUTES * MINUTE_MS);
}

export function isPastDeadline(
    date: string,
    startTime: string,
    now: Date,
    deadlineOverride?: Date | null,
    confirmed = true,
    rules: TimingRules = {},
): boolean {
    const window = getWindow(date, startTime, deadlineOverride, rules);
    return now.getTime() >= (confirmed ? window.deadlineAt : window.confirmBy).getTime();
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
    confirmed = false,
    rules: TimingRules = {},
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

    const { opensAt, confirmBy, deadlineAt } = getWindow(date, startTime, deadlineOverride, rules);
    if (now.getTime() >= (confirmed ? deadlineAt : confirmBy).getTime()) {
        return { canHadir: false, canIzin: false, message: 'Batas konfirmasi sudah lewat.' };
    }

    const canHadir = confirmed && now.getTime() >= opensAt.getTime();
    return {
        canHadir,
        canIzin: true,
        message: canHadir
            ? null
            : `Absen dibuka pukul ${formatWitTime(opensAt)} WIT pada hari jaga. Izin bisa diajukan kapan saja sebelum batas konfirmasi.`,
    };
}