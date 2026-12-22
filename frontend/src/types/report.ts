import type { PageMeta } from './common';
import type { AttendanceStatus } from './schedule';

export interface StatusCounts {
    total: number;
    hadir: number;
    izin: number;
    tidakHadir: number;
    menunggu: number;
}

export interface DashboardItem {
    id: string;
    name: string;
    phone: string;
    category: string;
    status: AttendanceStatus;
    checkedInAt: string | null;
}

export interface DashboardData {
    period: string;
    date: string; // YYYY-MM-DD
    totals: StatusCounts & { activePetugas: number };
    items: DashboardItem[];
}

export type RecapScope = 'monthly' | 'quarterly' | 'yearly';

export interface RecapParams {
    scope: RecapScope;
    year: number;
    month: number;
    quarter: number;
    search?: string;
    // Kosong = semua kategori.
    categoryId?: string;
}

export interface RecapRow extends StatusCounts {
    userId: string;
    name: string;
    phone: string;
    category: string | null;
}

export interface RecapResult {
    scope: RecapScope;
    label: string;
    range: { from: string; to: string };
    items: RecapRow[];
    meta: PageMeta;
}

export interface CalendarDay {
    assignmentId: string;
    date: string; // YYYY-MM-DD
    status: AttendanceStatus;
    checkedInAt: string | null;
}

export interface PetugasCalendar {
    user: { id: string; name: string; phone: string };
    period: string;
    summary: StatusCounts;
    days: CalendarDay[];
}