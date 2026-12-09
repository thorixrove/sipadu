'use client';

import { Camera } from 'lucide-react';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import Button from '@/components/atoms/button';

interface PhotoPickerProps {
    onSelect: (file: File) => void;
    disabled?: boolean;
    error?: string | null;
}

export default function PhotoPicker({ onSelect, disabled, error }: PhotoPickerProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const urlRef = useRef<string | null>(null);
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        return () => {
            // Lepas URL sementara saat komponen dilepas agar memori tidak bocor.
            if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        };
    }, []);

    function handleChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (!file) return;
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = URL.createObjectURL(file);
        setPreview(urlRef.current);
        onSelect(file);
    }

    return (
        <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Bukti Hadir (foto)</p>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                capture="user"
                onChange={handleChange}
                disabled={disabled}
                className="sr-only"
                aria-label="Ambil foto bukti hadir"
                tabIndex={-1}
            />
            {preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={preview}
                    alt="Pratinjau foto bukti hadir"
                    className="max-h-64 w-full rounded-lg object-cover"
                />
            )}
            <Button
                variant="secondary"
                fullWidth
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
            >
                <Camera className="size-4" aria-hidden="true" />
                {preview ? 'Ambil Ulang Foto' : 'Ambil Foto'}
            </Button>
            {error && <p className="text-xs text-danger">{error}</p>}
        </div>
    );
}