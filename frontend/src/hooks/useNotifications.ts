'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { notificationService } from '@/lib/notificationService';
import type { NotificationFilters, NotificationList } from '@/types/notification';

interface State {
    key: string;
    data: NotificationList | null;
    error: string | null;
}

export function useNotifications(filters: NotificationFilters, page: number, limit: number) {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState<State>({ key: '', data: null, error: null });
    const { status, type } = filters;
    const key = [status, type, page, limit, version].join('|');

    useEffect(() => {
        let active = true;
        notificationService
            .list({ status, type }, page, limit)
            .then((data) => active && setState({ key, data, error: null }))
            .catch(
                (caught: unknown) => active && setState({ key, data: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [key, status, type, page, limit]);

    const reload = useCallback(() => setVersion((current) => current + 1), []);

    return { data: state.data, error: state.error, loading: state.key !== key, reload };
}