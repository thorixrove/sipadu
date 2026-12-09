import { CircleAlert, MapPin, MapPinCheck } from 'lucide-react';
import Button from '@/components/atoms/button';
import Spinner from '@/components/atoms/spinner';
import type { GeolocationState } from '@/hooks/useGeolocation';

interface LocationStatusProps {
    state: GeolocationState;
    onRetry: () => void;
}

export default function LocationStatus({ state, onRetry }: LocationStatusProps) {
    if (state.status === 'ready') {
        return (
            <div
                className="flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-sm text-green-800"
                role="status"
            >
                <MapPinCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                    <p className="font-medium">Lokasi Anda berhasil diakses</p>
                    <p className="text-xs text-green-700">
                        {state.coords.latitude.toFixed(5)}, {state.coords.longitude.toFixed(5)} (akurasi ±
                        {Math.round(state.accuracy)} m)
                    </p>
                </div>
            </div>
        );
    }

    if (state.status === 'error') {
        return (
            <div className="space-y-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800" role="alert">
                <div className="flex items-start gap-2">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <p>{state.message}</p>
                </div>
                <Button variant="secondary" onClick={onRetry}>
                    Coba lagi
                </Button>
            </div>
        );
    }

    return (
        <div
            className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2.5 text-sm text-slate-700"
            role="status"
        >
            {state.status === 'loading' ? <Spinner /> : <MapPin className="size-4" aria-hidden="true" />}
            Mengambil lokasi Anda...
        </div>
    );
}