'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { userService } from '@/lib/userService';
import type { Paginated } from '@/types/common';
import type { PetugasListParams } from '@/types/petugas';
import type { PublicUser } from '@/types/user';

interface State {
    key: string;
    data: Paginated<PublicUser> | null;
    error: string | null;
}

// Daftar petugas per halaman untuk halaman Daftar Petugas.
export function usePetugasList(params: PetugasListParams, page: number, limit: number) {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState<State>({ key: '', data: null, error: null });
    const { search, categoryId } = params;
    const key = [search, categoryId, page, limit, version].join('|');

    useEffect(() => {
        let active = true;
        userService
            .listPage({ search, categoryId }, page, limit)
            .then((data) => active && setState({ key, data, error: null }))
            .catch(
                (caught: unknown) => active && setState({ key, data: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [key, search, categoryId, page, limit]);

    const reload = useCallback(() => setVersion((current) => current + 1), []);

    return { data: state.data, error: state.error, loading: state.key !== key, reload };
}