import type { Coordinates, MySchedule } from '@/types/mySchedule';
import { apiRequest } from './apiClient';

export const myScheduleService = {
    get: (): Promise<MySchedule> => apiRequest<MySchedule>('/my-schedule'),

    submitHadir(id: string, photo: Blob, coords: Coordinates): Promise<{ id: string }> {
        const form = new FormData();
        form.append('latitude', String(coords.latitude));
        form.append('longitude', String(coords.longitude));
        form.append('photo', photo, 'bukti-hadir.jpg');
        return apiRequest<{ id: string }>(`/my-schedule/${id}/hadir`, { method: 'POST', body: form });
    },

    submitIzin: (id: string, reason: string): Promise<{ id: string }> =>
        apiRequest<{ id: string }>(`/my-schedule/${id}/izin`, { method: 'POST', body: { reason } }),
};