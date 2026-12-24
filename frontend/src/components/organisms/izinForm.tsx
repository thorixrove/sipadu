'use client';

import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import TextareaField from '@/components/molecules/textareaField';
import SelectField from '@/components/molecules/selectField';
import type { ReplacementOption } from '@/types/mySchedule';

interface IzinFormProps {
    onSubmit: (reason: string, replacementId?: string) => void | Promise<void>;
    // Rekan sekategori yang boleh diusulkan sebagai pengganti.
    options: ReplacementOption[];
    loading: boolean;
    error: string | null;
}

export default function IzinForm({ onSubmit, options, loading, error }: IzinFormProps) {
    const [reason, setReason] = useState('');
    const [replacementId, setReplacementId] = useState('');
    const [fieldError, setFieldError] = useState<string | null>(null);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const trimmed = reason.trim();
        if (trimmed.length < 5) {
            setFieldError('Keterangan izin minimal 5 karakter.');
            return;
        }
        setFieldError(null);
        void onSubmit(trimmed, replacementId || undefined);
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

            <div className="space-y-1.5">
                <SelectField
                    id="izin-replacement"
                    label="Usulan pengganti (opsional)"
                    value={replacementId}
                    onChange={(event) => setReplacementId(event.target.value)}
                    disabled={loading}
                >
                    <option value="">Tidak ada usulan</option>
                    {options.map((option) => (
                        <option key={option.id} value={option.id}>
                            {option.name}
                        </option>
                    ))}
                </SelectField>
                <p className="text-xs text-slate-500">
                    Posisi jaga Anda otomatis ditukar dengan rekan yang belum berjaga bulan ini. Rekan yang Anda
                    pilih didahulukan bila memenuhi syarat; bila tidak, sistem memilih rekan lain secara acak.
                </p>
            </div>
            <div className="flex justify-end">
                <Button type="submit" variant="accent" loading={loading}>
                    Kirim
                </Button>
            </div>
        </form>
    );
}