'use client';

import { useCallback, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';

// Menjalankan satu aksi (tambah/ganti/hapus/dll) dengan status sibuk dan pesan error bersama.
export function useScheduleActions(onChanged: () => void) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = useCallback(
        async function run<T>(task: () => Promise<T>): Promise<T | null> {
            setBusy(true);
            setError(null);
            try {
                const result = await task();
                onChanged();
                return result;
            } catch (caught) {
                setError(errorMessage(caught));
                return null;
            } finally {
                setBusy(false);
            }
        },
        [onChanged],
    );

    const clearError = useCallback(() => setError(null), []);

    return { busy, error, run, clearError };
}