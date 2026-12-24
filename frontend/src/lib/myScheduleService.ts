import type { Coordinates, IzinResult, MySchedule, ReplacementOption } from '@/types/mySchedule';
import { apiRequest } from './apiClient';

export const myScheduleService = {
    get: (): Promise<MySchedule> => apiRequest<MySchedule>('/my-schedule'),

    confirmPresence: (id: string): Promise<{ id: string }> =>
        apiRequest<{ id: string }>(`/my-schedule/${id}/konfirmasi`, { method: 'POST' }),

    submitHadir(id: string, photo: Blob, coords: Coordinates): Promise<{ id: string }> {
        const form = new FormData();
        form.append('latitude', String(coords.latitude));
        form.append('longitude', String(coords.longitude));
        form.append('photo', photo, 'bukti-hadir.jpg');
        return apiRequest<{ id: string }>(`/my-schedule/${id}/hadir`, { method: 'POST', body: form });
    },

    submitIzin: (id: string, reason: string, replacementId?: string): Promise<IzinResult> =>
        apiRequest<IzinResult>(`/my-schedule/${id}/izin`, {
            method: 'POST',
            body: { reason, replacementId },
        }),

    replacements: (id: string): Promise<ReplacementOption[]> =>
        apiRequest<ReplacementOption[]>(`/my-schedule/${id}/replacements`),
};