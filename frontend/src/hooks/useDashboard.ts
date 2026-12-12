'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { reportService } from '@/lib/reportService';
import type { DashboardData } from '@/types/report';

interface State {
    key: string;
    data: DashboardData | null;
    error: string | null;
}

// date kosong = hari ini (ditentukan server).
export function useDashboard(date: string) {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState<State>({ key: '', data: null, error: null });
    const key = `${date}|${version}`;

    useEffect(() => {
        let active = true;
        reportService
            .dashboard(date || undefined)
            .then((data) => active && setState({ key, data, error: null }))
            .catch(
                (caught: unknown) => active && setState({ key, data: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [key, date]);

    const reload = useCallback(() => setVersion((current) => current + 1), []);

    // Data lama tetap tampil selama data baru dimuat.
    return { data: state.data, error: state.error, loading: state.key !== key, reload };
}