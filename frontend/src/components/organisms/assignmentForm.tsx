'use client';

import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Checkbox from '@/components/atoms/checkbox';
import FormField from '@/components/molecules/formField';
import SelectField from '@/components/molecules/selectField';
import { formatDateLong, formatPhone, todayWit } from '@/lib/date';
import type { PublicUser } from '@/types/user';

export interface AssignmentValues {
    date: string;
    userId: string;
    force: boolean;
}

interface AssignmentFormProps {
    mode: 'add' | 'replace';
    petugas: PublicUser[];
    // Mode replace: tanggal dan petugas yang sedang menjaga.
    date?: string;
    currentUser?: { id: string; name: string };
    // Mode replace: usulan pengganti dari petugas yang izin, terpilih lebih dulu.
    suggestedUserId?: string;
    loading: boolean;
    error: string | null;
    onSubmit: (values: AssignmentValues) => void | Promise<void>;
}

export default function AssignmentForm({
    mode,
    petugas,
    date,
    currentUser,
    suggestedUserId,
    loading,
    error,
    onSubmit,
}: AssignmentFormProps) {
    const [chosenDate, setChosenDate] = useState(date ?? todayWit());
    const [userId, setUserId] = useState(suggestedUserId ?? '');
    const [force, setForce] = useState(false);
    const [errors, setErrors] = useState<{ date?: string; userId?: string }>({});

    const options = petugas
        .filter((user) => user.id !== currentUser?.id)
        .sort((a, b) => a.name.localeCompare(b.name, 'id'));

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const next: typeof errors = {};
        if (!chosenDate) next.date = 'Tanggal wajib diisi.';
        if (!userId) next.userId = 'Pilih petugas.';
        setErrors(next);
        if (Object.keys(next).length > 0) return;
        void onSubmit({ date: chosenDate, userId, force });
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && <Alert>{error}</Alert>}

            {mode === 'add' ? (
                <FormField
                    id="assignment-date"
                    label="Tanggal Jaga"
                    type="date"
                    value={chosenDate}
                    onChange={(event) => setChosenDate(event.target.value)}
                    error={errors.date}
                    disabled={loading}
                />
            ) : (
                <dl className="space-y-1 rounded-lg bg-slate-100 px-3 py-2 text-sm">
                    <div className="flex justify-between gap-3">
                        <dt className="text-slate-600">Tanggal</dt>
                        <dd className="font-medium text-slate-900">{date ? formatDateLong(date) : '-'}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                        <dt className="text-slate-600">Petugas saat ini</dt>
                        <dd className="font-medium text-slate-900">{currentUser?.name}</dd>
                    </div>
                </dl>
            )}

            <SelectField
                id="assignment-user"
                label={mode === 'add' ? 'Petugas' : 'Ganti dengan'}
                value={userId}
                onChange={(event) => setUserId(event.target.value)}
                error={errors.userId}
                disabled={loading}
            >
                <option value="">Pilih petugas</option>
                {options.map((user) => (
                    <option key={user.id} value={user.id}>
                        {user.name} ({formatPhone(user.phone)})
                    </option>
                ))}
            </SelectField>

            <label className="flex items-start gap-2 text-sm text-slate-700">
                <Checkbox
                    className="mt-0.5"
                    checked={force}
                    onChange={(event) => setForce(event.target.checked)}
                    disabled={loading}
                />
                Izinkan lebih dari 1 jaga pada bulan ini
            </label>

            <div className="flex justify-end">
                <Button type="submit" loading={loading}>
                    {mode === 'add' ? 'Tambah Jadwal' : 'Ganti Petugas'}
                </Button>
            </div>
        </form>
    );
}