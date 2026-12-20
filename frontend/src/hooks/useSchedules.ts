'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { scheduleService } from '@/lib/scheduleService';
import type { ScheduleList } from '@/types/schedule';

interface Params {
    period: string;
    categoryId: string;
    search: string;
    page: number;
    limit: number;
}

interface Result {
    key: string;
    data: ScheduleList | null;
    error: string | null;
}

export function useSchedules({ period, categoryId, search, page, limit }: Params) {
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState<Result>({ key: '', data: null, error: null });
    const key = `${period}|${categoryId}|${search}|${page}|${limit}|${version}`;

    useEffect(() => {
        // Menunggu kategori terpilih agar tidak memuat jadwal semua kategori.
        if (!categoryId) return;
        let active = true;
        scheduleService
            .list({ period, categoryId, search, page, limit })
            .then((data) => active && setResult({ key, data, error: null }))
            .catch(
                (caught: unknown) => active && setResult({ key, data: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [key, period, categoryId, search, page, limit]);

    const reload = useCallback(() => setVersion((current) => current + 1), []);

    // Data lama tetap tampil selama data baru dimuat.
    return { data: result.data, error: result.error, loading: result.key !== key, reload };
}