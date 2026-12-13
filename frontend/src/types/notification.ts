import type { Paginated } from './common';

export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED';
export type NotificationType = 'JADWAL_PRIBADI' | 'JADWAL_GRUP' | 'PASSWORD_AWAL';

export interface NotificationItem {
    id: string;
    type: NotificationType;
    target: string;
    message: string;
    status: NotificationStatus;
    attempts: number;
    error: string | null;
    createdAt: string;
    sentAt: string | null;
    user: { name: string } | null;
}

export type NotificationList = Paginated<NotificationItem>;

export interface NotificationStatusInfo {
    provider: string;
    groupConfigured: boolean;
    pending: number;
    failed: number;
}

export interface RunResult {
    planned: number;
    sent: number;
    failed: number;
}

export interface NotificationFilters {
    status: NotificationStatus | '';
    type: NotificationType | '';
}