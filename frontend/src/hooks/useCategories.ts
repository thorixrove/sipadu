'use client';

import { useCallback, useEffect, useState } from 'react';
import { categoryService } from '@/lib/categoryService';
import { errorMessage } from '@/lib/errorMessage';
import type { Category } from '@/types/category';

interface State {
    version: number;
    categories: Category[];
    error: string | null;
}

// Daftar kategori petugas (beserta jumlah petugas) untuk filter dan form.
export function useCategories() {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState<State>({ version: -1, categories: [], error: null });

    useEffect(() => {
        let active = true;
        categoryService
            .list()
            .then((categories) => active && setState({ version, categories, error: null }))
            .catch(
                (caught: unknown) =>
                    active && setState({ version, categories: [], error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [version]);

    const reload = useCallback(() => setVersion((current) => current + 1), []);

    return { categories: state.categories, error: state.error, loaded: state.version === version, reload };
}