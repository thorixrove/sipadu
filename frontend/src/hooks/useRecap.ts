'use client';

import { useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { reportService } from '@/lib/reportService';
import type { RecapParams, RecapResult } from '@/types/report';

interface State {
    key: string;
    data: RecapResult | null;
    error: string | null;
}

export function useRecap(params: RecapParams, page: number, limit: number) {
    const [state, setState] = useState<State>({ key: '', data: null, error: null });
    const { scope, year, month, quarter, search, categoryId } = params;
    const key = [scope, year, month, quarter, search ?? '', categoryId ?? '', page, limit].join('|');

    useEffect(() => {
        let active = true;
        reportService
            .recap({ scope, year, month, quarter, search, categoryId }, page, limit)
            .then((data) => active && setState({ key, data, error: null }))
            .catch(
                (caught: unknown) => active && setState({ key, data: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [key, scope, year, month, quarter, search, categoryId, page, limit]);

    return { data: state.data, error: state.error, loading: state.key !== key };
}