'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { myScheduleService } from '@/lib/myScheduleService';
import type { MySchedule } from '@/types/mySchedule';

interface State {
    version: number;
    data: MySchedule | null;
    error: string | null;
}

export function useMySchedule() {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState<State>({ version: -1, data: null, error: null });

    useEffect(() => {
        let active = true;
        myScheduleService
            .get()
            .then((data) => active && setState({ version, data, error: null }))
            .catch(
                (caught: unknown) =>
                    active && setState({ version, data: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [version]);

    const reload = useCallback(() => setVersion((current) => current + 1), []);

    return { data: state.data, error: state.error, loading: state.version !== version, reload };
}