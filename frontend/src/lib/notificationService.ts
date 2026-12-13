import type {
    NotificationFilters,
    NotificationList,
    NotificationStatusInfo,
    RunResult,
} from '@/types/notification';
import { apiRequest } from './apiClient';
import { toQueryString } from './queryString';

export const notificationService = {
    list: (filters: NotificationFilters, page: number, limit: number): Promise<NotificationList> =>
        apiRequest<NotificationList>(`/notifications?${toQueryString({ ...filters, page, limit })}`),

    status: (): Promise<NotificationStatusInfo> =>
        apiRequest<NotificationStatusInfo>('/notifications/status'),

    run: (): Promise<RunResult> => apiRequest<RunResult>('/notifications/run', { method: 'POST' }),

    retry: (id: string): Promise<{ message: string }> =>
        apiRequest<{ message: string }>(`/notifications/${id}/retry`, { method: 'POST' }),
};