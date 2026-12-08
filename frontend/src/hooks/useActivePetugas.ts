'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { userService } from '@/lib/userService';
import type { PublicUser } from '@/types/user';

interface State {
    version: number;
    petugas: PublicUser[];
    error: string | null;
}

// Daftar petugas aktif untuk pilihan (dropdown) pada form jadwal.
export function useActivePetugas() {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState<State>({ version: -1, petugas: [], error: null });

    useEffect(() => {
        let active = true;
        userService
            .list()
            .then(({ items }) => {
                if (active)
                    setState({ version, petugas: items.filter((user) => user.isActive), error: null });
            })
            .catch((caught: unknown) => {
                if (active) setState({ version, petugas: [], error: errorMessage(caught) });
            });
        return () => {
            active = false;
        };
    }, [version]);

    const reload = useCallback(() => setVersion((current) => current + 1), []);

    return { petugas: state.petugas, error: state.error, loading: state.version !== version, reload };
}