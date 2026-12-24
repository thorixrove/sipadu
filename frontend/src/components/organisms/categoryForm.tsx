'use client';

import { type FormEvent, useState } from 'react';
import Button from '@/components/atoms/button';
import FormField from '@/components/molecules/formField';
import type { Category, CategoryInput } from '@/types/category';

interface FormValues {
    name: string;
    shiftSize: string;
    startTime: string;
    endTime: string;
    confirmBeforeMinutes: string;
    opensBeforeMinutes: string;
    deadlineAfterMinutes: string;
    remindBeforeMinutes: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const EMPTY: FormValues = { name: '', shiftSize: '2', startTime: '08:00', endTime: '16:00', confirmBeforeMinutes: '3', opensBeforeMinutes: '1', deadlineAfterMinutes: '3', remindBeforeMinutes: '4' };

// Diisi dalam jam, disimpan dalam menit.
const TIMING_FIELDS = [
    ['confirmBeforeMinutes', 'Batas konfirmasi (jam sebelum)'],
    ['opensBeforeMinutes', 'Absen dibuka (jam sebelum)'],
    ['deadlineAfterMinutes', 'Batas absen (jam sesudah)'],
    ['remindBeforeMinutes', 'Pesan hari-H (jam sebelum)'],
] as const;

function toValues(category: Category): FormValues {
    return {
        name: category.name,
        shiftSize: String(category.shiftSize),
        startTime: category.startTime,
        endTime: category.endTime,
        confirmBeforeMinutes: String(category.confirmBeforeMinutes / 60),
        opensBeforeMinutes: String(category.opensBeforeMinutes / 60),
        deadlineAfterMinutes: String(category.deadlineAfterMinutes / 60),
        remindBeforeMinutes: String(category.remindBeforeMinutes / 60),
    };
}

function validate(values: FormValues): FormErrors {
    const errors: FormErrors = {};
    const size = Number(values.shiftSize);
    if (!values.name.trim()) errors.name = 'Nama kategori wajib diisi.';
    if (!Number.isInteger(size) || size < 1 || size > 10) {
        errors.shiftSize = 'Isi angka bulat 1 sampai 10.';
    }
    if (!values.startTime) errors.startTime = 'Jam masuk wajib diisi.';
    if (!values.endTime) errors.endTime = 'Jam selesai wajib diisi.';
    if (values.startTime && values.endTime && values.endTime === values.startTime) {
        errors.endTime = 'Jam selesai tidak boleh sama dengan jam masuk.';
    }
    for (const [key] of TIMING_FIELDS) {
        const hours = Number(values[key]);
        if (values[key] === '' || !(hours >= 0 && hours <= 12)) errors[key] = 'Isi 0 sampai 12 jam.';
    }
    return errors;
}

interface CategoryFormProps {
    // Tanpa category berarti kategori baru.
    category?: Category;
    submitLabel: string;
    busy: boolean;
    onSubmit: (input: CategoryInput) => Promise<boolean>;
    onCancel: () => void;
}

// Isian satu kategori: nama dan aturan jadwalnya. Dipakai untuk halaman tambah dan ubah.
export default function CategoryForm({ category, submitLabel, busy, onSubmit, onCancel }: CategoryFormProps) {
    const idPrefix = 'kategori';
    const [values, setValues] = useState(() => (category ? toValues(category) : EMPTY));
    const [errors, setErrors] = useState<FormErrors>({});

    function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
        setValues((current) => ({ ...current, [key]: value }));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const found = validate(values);
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        await onSubmit({
            name: values.name.trim(),
            shiftSize: Number(values.shiftSize),
            startTime: values.startTime,
            endTime: values.endTime,
            confirmBeforeMinutes: Math.round(Number(values.confirmBeforeMinutes) * 60),
            opensBeforeMinutes: Math.round(Number(values.opensBeforeMinutes) * 60),
            deadlineAfterMinutes: Math.round(Number(values.deadlineAfterMinutes) * 60),
            remindBeforeMinutes: Math.round(Number(values.remindBeforeMinutes) * 60),
        });
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <h2 className="text-base font-bold text-slate-900">Data kategori</h2>
            <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                    id={`${idPrefix}-name`}
                    label="Nama kategori"
                    value={values.name}
                    onChange={(event) => set('name', event.target.value)}
                    error={errors.name}
                    disabled={busy}
                />
                <FormField
                    id={`${idPrefix}-size`}
                    label="Petugas per hari"
                    type="number"
                    inputMode="numeric"
                    value={values.shiftSize}
                    onChange={(event) => set('shiftSize', event.target.value)}
                    error={errors.shiftSize}
                    disabled={busy}
                />
            </div>
            <h2 className="border-t border-slate-100 pt-5 text-base font-bold text-slate-900">Jam jaga</h2>
            <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                    id={`${idPrefix}-start`}
                    label="Jam masuk (WIT)"
                    type="time"
                    value={values.startTime}
                    onChange={(event) => set('startTime', event.target.value)}
                    error={errors.startTime}
                    disabled={busy}
                />
                <FormField
                    id={`${idPrefix}-end`}
                    label="Jam selesai (WIT)"
                    type="time"
                    value={values.endTime}
                    onChange={(event) => set('endTime', event.target.value)}
                    error={errors.endTime}
                    disabled={busy}
                />
            </div>
            <h2 className="border-t border-slate-100 pt-5 text-base font-bold text-slate-900">Aturan waktu</h2>
            <div className="grid gap-4 sm:grid-cols-2">
                {TIMING_FIELDS.map(([key, label]) => (
                    <FormField
                        key={key}
                        id={`${idPrefix}-${key}`}
                        label={label}
                        type="number"
                        step="0.5"
                        value={values[key]}
                        onChange={(event) => set(key, event.target.value)}
                        error={errors[key]}
                        disabled={busy}
                    />
                ))}
            </div>
            <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={onCancel} disabled={busy}>
                    Batal
                </Button>
                <Button type="submit" loading={busy}>
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
}