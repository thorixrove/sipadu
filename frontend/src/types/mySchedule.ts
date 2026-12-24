import type { AttendanceStatus } from './schedule';

export interface AllowedActions {
    canHadir: boolean;
    canIzin: boolean;
    message: string | null;
    opensAt: string;
    confirmBy: string;
    deadlineAt: string;
}

export interface MyAssignment {
    id: string;
    date: string; // YYYY-MM-DD
    startTime: string;
    endTime: string;
    status: AttendanceStatus;
    // Petugas sudah menyatakan akan hadir (langkah 1), belum tentu sudah absen.
    presenceConfirmed: boolean;
    izinReason: string | null;
    // Nama rekan yang diusulkan sebagai pengganti saat izin.
    replacement: string | null;
    // Penugasan ini diatur otomatis oleh sistem (pengganti atau hasil tukar jadwal).
    autoPlotted: boolean;
    partners: string[];
    checkedInAt: string | null;
    hasPhoto: boolean;
    actions: AllowedActions;
}

// Hasil pengajuan izin. swap terisi bila posisi jaga langsung ditukar dengan petugas yang belum berjaga.
export interface IzinResult {
    id: string;
    swap: { with: string; movedTo: string } | null;
}

// Rekan yang boleh diusulkan sebagai pengganti.
export interface ReplacementOption {
    id: string;
    name: string;
}

export interface MySchedule {
    serverTime: string;
    current: MyAssignment | null;
    history: MyAssignment[];
}

export interface Coordinates {
    latitude: number;
    longitude: number;
}

export interface AttendanceDetail {
    id: string;
    user: { name: string; phone: string };
    date: string;
    startTime: string;
    endTime: string;
    status: AttendanceStatus;
    izinReason: string | null;
    izinCountThisYear: number;
    attendance: { checkedInAt: string; latitude: number; longitude: number } | null;
}