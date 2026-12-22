import type { DashboardData, PetugasCalendar, RecapParams, RecapResult } from '@/types/report';
import { apiBlob, apiRequest } from './apiClient';
import { toQueryString } from './queryString';

function recapQuery(params: RecapParams): Record<string, string | number | undefined> {
    return {
        scope: params.scope,
        year: params.year,
        // Hanya kirim bulan/triwulan yang relevan dengan jenis rekap.
        month: params.scope === 'monthly' ? params.month : undefined,
        quarter: params.scope === 'quarterly' ? params.quarter : undefined,
        search: params.search,
        categoryId: params.categoryId,
    };
}

// Nama file unduhan, sama dengan yang dibuat backend.
export function recapFilename(params: RecapParams): string {
    const pad = (value: number) => String(value).padStart(2, '0');
    const slug =
        params.scope === 'monthly'
            ? `${params.year}-${pad(params.month)}`
            : params.scope === 'quarterly'
                ? `${params.year}-tw${params.quarter}`
                : String(params.year);
    return `rekap-jadwal-${slug}.xlsx`;
}

export const reportService = {
    dashboard: (date?: string, categoryId?: string): Promise<DashboardData> =>
        apiRequest<DashboardData>(`/reports/dashboard?${toQueryString({ date, categoryId })}`),

    recap: (params: RecapParams, page: number, limit: number): Promise<RecapResult> =>
        apiRequest<RecapResult>(
            `/reports/recap?${toQueryString({ ...recapQuery(params), page, limit })}`,
        ),

    exportRecap: (params: RecapParams): Promise<Blob> =>
        apiBlob(`/reports/recap/export?${toQueryString(recapQuery(params))}`),

    petugasCalendar: (userId: string, period: string): Promise<PetugasCalendar> =>
        apiRequest<PetugasCalendar>(`/reports/petugas/${userId}?${toQueryString({ period })}`),
};