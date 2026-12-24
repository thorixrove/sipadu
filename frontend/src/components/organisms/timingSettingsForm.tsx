'use client';

import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import FormField from '@/components/molecules/formField';
import { errorMessage } from '@/lib/errorMessage';
import { TIMING_LIMITS, type TimingSettings } from '@/types/settings';

interface TimingSettingsFormProps {
    timing: TimingSettings;
    onSave: (values: TimingSettings) => Promise<void>;
}

function parseMinutes(value: string, limits: { min: number; max: number }, label: string): [number, string | null] {
    const parsed = Number(value);
    if (!Number.isInteger(parsed)) return [0, `${label} harus berupa angka bulat (menit).`];
    if (parsed < limits.min || parsed > limits.max) {
        return [parsed, `${label} harus antara ${limits.min} dan ${limits.max} menit.`];
    }
    return [parsed, null];
}

export default function TimingSettingsForm({ timing, onSave }: TimingSettingsFormProps) {
    const [deadline, setDeadline] = useState(String(timing.confirmDeadlineMinutes));
    const [replacement, setReplacement] = useState(String(timing.replacementConfirmMinutes));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    const [deadlineValue, deadlineError] = parseMinutes(
        deadline,
        TIMING_LIMITS.confirmDeadline,
        'Batas konfirmasi',
    );
    const [replacementValue, replacementError] = parseMinutes(
        replacement,
        TIMING_LIMITS.replacementConfirm,
        'Waktu konfirmasi pengganti',
    );
    const changed =
        deadlineValue !== timing.confirmDeadlineMinutes ||
        replacementValue !== timing.replacementConfirmMinutes;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (deadlineError || replacementError) return;
        setSaving(true);
        setError(null);
        setSaved(false);
        try {
            await onSave({
                confirmDeadlineMinutes: deadlineValue,
                replacementConfirmMinutes: replacementValue,
            });
            setSaved(true);
        } catch (caught) {
            setError(errorMessage(caught));
        } finally {
            setSaving(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && <Alert>{error}</Alert>}
            {saved && <Alert variant="success">Pengaturan waktu disimpan dan langsung berlaku.</Alert>}
            <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                    id="timing-replacement"
                    label="Waktu konfirmasi pengganti (menit sejak ditunjuk)"
                    type="number"
                    inputMode="numeric"
                    value={replacement}
                    onChange={(event) => setReplacement(event.target.value)}
                    error={replacementError}
                    disabled={saving}
                />
            </div>
            <ul className="space-y-1 rounded-lg bg-slate-100 p-3 text-xs text-slate-700">
                <li>Batas konfirmasi dan batas absen diatur per kategori di menu Kelola Kategori.</li>
                <li>Pengganti diberi waktu sejak ditunjuk, paling lama sampai jam jaga selesai.</li>
            </ul>
            <div className="flex justify-end">
                <Button type="submit" loading={saving} disabled={!changed || Boolean(deadlineError || replacementError)}>
                    Simpan Waktu
                </Button>
            </div>
        </form>
    );
}