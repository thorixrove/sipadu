'use client';

import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import TextareaField from '@/components/molecules/textareaField';

interface IzinFormProps {
    onSubmit: (reason: string) => void | Promise<void>;
    loading: boolean;
    error: string | null;
}

export default function IzinForm({ onSubmit, loading, error }: IzinFormProps) {
    const [reason, setReason] = useState('');
    const [fieldError, setFieldError] = useState<string | null>(null);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const trimmed = reason.trim();
        if (trimmed.length < 5) {
            setFieldError('Keterangan izin minimal 5 karakter.');
            return;
        }
        setFieldError(null);
        void onSubmit(trimmed);
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <TextareaField
                id="izin-reason"
                label="Keterangan izin"
                rows={4}
                maxLength={300}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                error={fieldError}
                hint="Jelaskan alasan Anda tidak bisa bertugas."
                disabled={loading}
            />
            <div className="flex justify-end">
                <Button type="submit" variant="accent" loading={loading}>
                    Kirim
                </Button>
            </div>
        </form>
    );
}