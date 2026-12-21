'use client';

import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/errorMessage';
import { settingsService } from '@/lib/settingsService';
import type { MessageTemplate, TimingSettings } from '@/types/settings';

interface State {
    version: number;
    templates: MessageTemplate[];
    timing: TimingSettings | null;
    error: string | null;
}

// Template pesan dan pengaturan waktu konfirmasi untuk halaman Pengaturan Pesan.
export function useMessageSettings() {
    const [version, setVersion] = useState(0);
    const [state, setState] = useState<State>({ version: -1, templates: [], timing: null, error: null });

    useEffect(() => {
        let active = true;
        Promise.all([settingsService.templates(), settingsService.timing()])
            .then(
                ([templates, timing]) =>
                    active && setState({ version, templates, timing, error: null }),
            )
            .catch(
                (caught: unknown) =>
                    active &&
                    setState({ version, templates: [], timing: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [version]);

    const reload = useCallback(() => setVersion((current) => current + 1), []);

    return {
        templates: state.templates,
        timing: state.timing,
        error: state.error,
        loaded: state.version === version,
        reload,
    };
}