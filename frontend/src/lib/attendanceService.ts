import type { AttendanceDetail } from '@/types/mySchedule';
import { apiBlob, apiRequest } from './apiClient';

export const attendanceService = {
    // Khusus admin.
    detail: (assignmentId: string): Promise<AttendanceDetail> =>
        apiRequest<AttendanceDetail>(`/attendances/${assignmentId}`),

    // Admin atau pemilik jadwal.
    photo: (assignmentId: string): Promise<Blob> => apiBlob(`/attendances/${assignmentId}/photo`),
};