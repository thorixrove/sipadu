import type {
    AddAssignmentInput,
    GenerateResult,
    GenerateScheduleRequest,
    ReplaceAssignmentInput,
    ResetResult,
    ScheduleList,
    ScheduleRow,
} from '@/types/schedule';
import { apiRequest } from './apiClient';
import { toQueryString } from './queryString';

interface ListParams {
    period: string;
    categoryId: string;
    search?: string;
    page: number;
    limit: number;
}

export const scheduleService = {
    list: (params: ListParams): Promise<ScheduleList> =>
        apiRequest<ScheduleList>(`/schedules?${toQueryString({ ...params })}`),

    generate: (input: GenerateScheduleRequest): Promise<GenerateResult> =>
        apiRequest<GenerateResult>('/schedules/generate', { method: 'POST', body: input }),

    reset: (period: string, categoryId: string): Promise<ResetResult> =>
        apiRequest<ResetResult>('/schedules/reset', { method: 'POST', body: { period, categoryId } }),

    add: (input: AddAssignmentInput): Promise<ScheduleRow> =>
        apiRequest<ScheduleRow>('/schedules/assignments', { method: 'POST', body: input }),

    replace: (id: string, input: ReplaceAssignmentInput): Promise<ScheduleRow> =>
        apiRequest<ScheduleRow>(`/schedules/assignments/${id}`, { method: 'PATCH', body: input }),

    remove: (id: string): Promise<{ message: string }> =>
        apiRequest<{ message: string }>(`/schedules/assignments/${id}`, { method: 'DELETE' }),
};