'use client';

import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import LocationStatus from '@/components/molecules/locationStatus';
import PhotoPicker from '@/components/molecules/photoPicker';
import { useGeolocation } from '@/hooks/useGeolocation';
import { compressImage } from '@/lib/imageCompress';
import type { Coordinates } from '@/types/mySchedule';

interface HadirFormProps {
    onSubmit: (photo: Blob, coords: Coordinates) => void | Promise<void>;
    loading: boolean;
    error: string | null;
}

// Lokasi diambil otomatis begitu form dibuka; foto diperkecil sebelum dikirim.
export default function HadirForm({ onSubmit, loading, error }: HadirFormProps) {
    const location = useGeolocation(true);
    const [photo, setPhoto] = useState<File | null>(null);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [preparing, setPreparing] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!photo) {
            setPhotoError('Ambil foto bukti hadir terlebih dahulu.');
            return;
        }
        if (location.status !== 'ready') return;

        setPhotoError(null);
        setPreparing(true);
        try {
            const compressed = await compressImage(photo);
            await onSubmit(compressed, location.coords);
        } catch (caught) {
            setPhotoError(caught instanceof Error ? caught.message : 'Foto gagal diproses.');
        } finally {
            setPreparing(false);
        }
    }

    const busy = loading || preparing;

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <PhotoPicker
                onSelect={(file) => {
                    setPhoto(file);
                    setPhotoError(null);
                }}
                disabled={busy}
                error={photoError}
            />
            <LocationStatus state={location} onRetry={location.retry} />
            <div className="flex justify-end">
                <Button
                    type="submit"
                    variant="accent"
                    loading={busy}
                    disabled={location.status !== 'ready'}
                >
                    Kirim
                </Button>
            </div>
        </form>
    );
}