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

// Contoh jam: jaga 08.00 ditambah sekian menit.
function addMinutes(time: string, minutes: number): string {
    const [hour, minute] = time.split(':').map(Number);
    const total = hour * 60 + minute + minutes;
    const h = Math.floor(total / 60) % 24;
    const m = total % 60;
    return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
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
                    id="timing-deadline"
                    label="Batas konfirmasi (menit setelah jam masuk)"
                    type="number"
                    inputMode="numeric"
                    value={deadline}
                    onChange={(event) => setDeadline(event.target.value)}
                    error={deadlineError}
                    disabled={saving}
                />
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
                <li>
                    Contoh: jaga pukul 08.00 maka petugas harus mengonfirmasi paling lambat pukul{' '}
                    <strong>{deadlineError ? '-' : addMinutes('08:00', deadlineValue)} WIT</strong>.
                    Jam ini sekaligus jam plotting otomatis dan tertulis di pesan pengingat.
                </li>
                <li>
                    Pengganti yang ditunjuk pukul {deadlineError ? '-' : addMinutes('08:00', deadlineValue)}{' '}
                    punya waktu sampai{' '}
                    <strong>
                        {deadlineError || replacementError
                            ? '-'
                            : addMinutes('08:00', deadlineValue + replacementValue)}{' '}
                        WIT
                    </strong>
                    , paling lama sampai jam jaga selesai.
                </li>
            </ul>
            <div className="flex justify-end">
                <Button type="submit" loading={saving} disabled={!changed || Boolean(deadlineError || replacementError)}>
                    Simpan Waktu
                </Button>
            </div>
        </form>
    );
}