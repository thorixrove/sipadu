'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { notificationService } from '@/lib/notificationService';
import type { NotificationStatusInfo } from '@/types/notification';

interface State {
    version: number;
    data: NotificationStatusInfo | null;
    error: string | null;
}

export function useNotificationStatus() {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState<State>({ version: -1, data: null, error: null });

    useEffect(() => {
        let active = true;
        notificationService
            .status()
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

    return { data: state.data, error: state.error, reload };
}