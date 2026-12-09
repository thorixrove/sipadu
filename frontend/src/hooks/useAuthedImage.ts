'use client';

import { useEffect, useState } from 'react';
import { attendanceService } from '@/lib/attendanceService';

interface State {
    id: string;
    url: string | null;
    error: boolean;
}

// Foto dilindungi token, jadi diambil lewat fetch lalu diubah menjadi URL sementara untuk <img>.
export function useAuthedImage(assignmentId: string | null) {
    const [state, setState] = useState<State | null>(null);

    useEffect(() => {
        if (!assignmentId) return;
        let active = true;
        let objectUrl: string | null = null;

        attendanceService
            .photo(assignmentId)
            .then((blob) => {
                objectUrl = URL.createObjectURL(blob);
                if (active) setState({ id: assignmentId, url: objectUrl, error: false });
            })
            .catch(() => {
                if (active) setState({ id: assignmentId, url: null, error: true });
            });

        return () => {
            active = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [assignmentId]);

    const ready = assignmentId !== null && state?.id === assignmentId;
    return {
        url: ready ? state.url : null,
        error: ready ? state.error : false,
        loading: assignmentId !== null && !ready,
    };
}