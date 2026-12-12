'use client';

import { useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { reportService } from '@/lib/reportService';
import type { PetugasCalendar } from '@/types/report';

interface State {
    key: string;
    data: PetugasCalendar | null;
    error: string | null;
}

export function usePetugasCalendar(userId: string, period: string) {
    const [state, setState] = useState<State>({ key: '', data: null, error: null });
    const key = `${userId}|${period}`;

    useEffect(() => {
        let active = true;
        reportService
            .petugasCalendar(userId, period)
            .then((data) => active && setState({ key, data, error: null }))
            .catch(
                (caught: unknown) => active && setState({ key, data: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [key, userId, period]);

    return { data: state.data, error: state.error, loading: state.key !== key };
}