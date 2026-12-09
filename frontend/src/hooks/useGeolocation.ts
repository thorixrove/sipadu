'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Coordinates } from '@/types/mySchedule';

export type GeolocationState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'ready'; coords: Coordinates; accuracy: number }
    | { status: 'error'; message: string };

interface Outcome {
    attempt: number;
    coords?: Coordinates;
    accuracy?: number;
    message?: string;
}

const ERROR_MESSAGES: Record<number, string> = {
    1: 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser, lalu coba lagi.',
    2: 'Lokasi tidak tersedia. Pastikan GPS atau layanan lokasi di HP Anda aktif.',
    3: 'Waktu pengambilan lokasi habis. Coba lagi di tempat yang lebih terbuka.',
};

// Mengambil lokasi saat `enabled` bernilai true (misalnya saat form absen dibuka).
export function useGeolocation(enabled: boolean): GeolocationState & { retry: () => void } {
    const [attempt, setAttempt] = useState(0);
    const [outcome, setOutcome] = useState<Outcome | null>(null);
    const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

    useEffect(() => {
        if (!enabled || !supported) return;
        let active = true;

        navigator.geolocation.getCurrentPosition(
            (position) => {
                if (!active) return;
                setOutcome({
                    attempt,
                    coords: { latitude: position.coords.latitude, longitude: position.coords.longitude },
                    accuracy: position.coords.accuracy,
                });
            },
            (failure) => {
                if (!active) return;
                setOutcome({ attempt, message: ERROR_MESSAGES[failure.code] ?? 'Lokasi gagal diambil.' });
            },
            { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
        );

        return () => {
            active = false;
        };
    }, [enabled, supported, attempt]);

    const retry = useCallback(() => setAttempt((current) => current + 1), []);

    let state: GeolocationState;
    if (!enabled) state = { status: 'idle' };
    else if (!supported) state = { status: 'error', message: 'Browser Anda tidak mendukung lokasi.' };
    else if (outcome?.attempt !== attempt) state = { status: 'loading' };
    else if (outcome.coords) {
        state = { status: 'ready', coords: outcome.coords, accuracy: outcome.accuracy ?? 0 };
    } else state = { status: 'error', message: outcome.message ?? 'Lokasi gagal diambil.' };

    return { ...state, retry };
}