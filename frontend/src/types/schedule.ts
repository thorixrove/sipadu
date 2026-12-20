import type { Paginated } from './common';

export type AttendanceStatus = 'MENUNGGU' | 'HADIR' | 'IZIN' | 'TIDAK_HADIR';

export interface ScheduleRow {
    id: string;
    date: string; // YYYY-MM-DD
    startTime: string;
    endTime: string;
    status: AttendanceStatus;
    izinReason: string | null;
    user: { id: string; name: string; phone: string; username: string };
    proof: { checkedInAt: string } | null;
    // Usulan pengganti dari petugas yang izin (bila ada).
    replacement: { id: string; name: string } | null;
    // Penugasan ini hasil plotting otomatis (pengganti petugas yang tidak mengonfirmasi).
    autoPlotted: boolean;
}

export interface ScheduleList extends Paginated<ScheduleRow> {
    period: string;
}

export interface GenerateScheduleInput {
    period: string;
    excludeDates: string[];
    includeWeekends: boolean;
}

// Permintaan ke server: isian form ditambah kategori yang sedang dikelola.
export interface GenerateScheduleRequest extends GenerateScheduleInput {
    categoryId: string;
}

export interface GenerateResult {
    period: string;
    createdDays: number;
    createdAssignments: number;
    unfilledDates: string[];
    shortage: number;
    message: string;
}

export interface AddAssignmentInput {
    date: string;
    categoryId: string;
    userId: string;
    force: boolean;
}

export interface ReplaceAssignmentInput {
    userId: string;
    force: boolean;
}

export interface ResetResult {
    period: string;
    removedAssignments: number;
    removedDays: number;
    message: string;
}