import type { AttendanceStatus } from './schedule';

export interface AllowedActions {
    canHadir: boolean;
    canIzin: boolean;
    message: string | null;
    opensAt: string;
    deadlineAt: string;
}

export interface MyAssignment {
    id: string;
    date: string; // YYYY-MM-DD
    startTime: string;
    endTime: string;
    status: AttendanceStatus;
    izinReason: string | null;
    // Nama rekan yang diusulkan sebagai pengganti saat izin.
    replacement: string | null;
    // Anda ditunjuk otomatis sebagai pengganti petugas yang tidak mengonfirmasi.
    autoPlotted: boolean;
    partners: string[];
    checkedInAt: string | null;
    hasPhoto: boolean;
    actions: AllowedActions;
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