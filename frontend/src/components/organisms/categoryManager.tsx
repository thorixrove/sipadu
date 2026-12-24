'use client';

import { Info, Pencil, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import IconButton from '@/components/atoms/iconButton';
import FormField from '@/components/molecules/formField';
import type { Category, CategoryInput } from '@/types/category';

interface CategoryManagerProps {
    categories: Category[];
    // id kosong (null) berarti kategori baru. Mengembalikan true bila berhasil disimpan.
    onSave: (id: string | null, input: CategoryInput) => Promise<boolean>;
    onDelete: (category: Category) => void;
    busy: boolean;
    error: string | null;
}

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
    idPrefix: string;
    initial: FormValues;
    submitLabel: string;
    busy: boolean;
    onSubmit: (input: CategoryInput) => Promise<boolean>;
    onCancel?: () => void;
}

// Isian satu kategori: nama dan aturan jadwalnya. Dipakai untuk kategori baru dan untuk mengubah.
function CategoryForm({ idPrefix, initial, submitLabel, busy, onSubmit, onCancel }: CategoryFormProps) {
    const [values, setValues] = useState(initial);
    const [errors, setErrors] = useState<FormErrors>({});

    function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
        setValues((current) => ({ ...current, [key]: value }));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const found = validate(values);
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        const saved = await onSubmit({
            name: values.name.trim(),
            shiftSize: Number(values.shiftSize),
            startTime: values.startTime,
            endTime: values.endTime,
            confirmBeforeMinutes: Math.round(Number(values.confirmBeforeMinutes) * 60),
            opensBeforeMinutes: Math.round(Number(values.opensBeforeMinutes) * 60),
            deadlineAfterMinutes: Math.round(Number(values.deadlineAfterMinutes) * 60),
            remindBeforeMinutes: Math.round(Number(values.remindBeforeMinutes) * 60),
        });
        // Formulir kategori baru dikosongkan setelah berhasil.
        if (saved && !onCancel) setValues(EMPTY);
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
            <div className="grid grid-cols-2 gap-3">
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
            <div className="grid grid-cols-2 gap-3">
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
                {onCancel && (
                    <Button variant="secondary" onClick={onCancel} disabled={busy}>
                        Batal
                    </Button>
                )}
                <Button type="submit" loading={busy}>
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
}

export default function CategoryManager({ categories, onSave, onDelete, busy, error }: CategoryManagerProps) {
    const [editingId, setEditingId] = useState<string | null>(null);

    async function save(id: string | null, input: CategoryInput): Promise<boolean> {
        const saved = await onSave(id, input);
        if (saved && id) setEditingId(null);
        return saved;
    }

    return (
        <div className="space-y-5">
            {error && <Alert>{error}</Alert>}
            <h3 className="text-sm font-semibold text-slate-900">Tambah kategori</h3>
            <section className="space-y-3 rounded-xl border border-slate-200 p-4" aria-label="Kategori baru">

                <CategoryForm
                    idPrefix="kategori-baru"
                    initial={EMPTY}
                    submitLabel="Tambah"
                    busy={busy}
                    onSubmit={(input) => save(null, input)}
                />
            </section>

            <section className="space-y-2" aria-label="Daftar kategori">
                <h3 className="text-sm font-semibold text-slate-900">
                    Daftar kategori <span className="font-normal text-slate-500">({categories.length})</span>
                </h3>
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                    {categories.length === 0 && (
                        <li className="px-4 py-4 text-center text-sm text-slate-500">Belum ada kategori.</li>
                    )}
                    {categories.map((category) => (
                        <li key={category.id} className={editingId === category.id ? 'bg-slate-50 p-4' : 'px-4 py-3'}>
                            {editingId === category.id ? (
                                <div className="space-y-3">
                                    <h4 className="text-sm font-semibold text-slate-900">Ubah kategori</h4>
                                    <CategoryForm
                                        idPrefix={`kategori-${category.id}`}
                                        initial={{
                                            name: category.name,
                                            shiftSize: String(category.shiftSize),
                                            startTime: category.startTime,
                                            endTime: category.endTime,
                                            confirmBeforeMinutes: String(category.confirmBeforeMinutes / 60),
                                            opensBeforeMinutes: String(category.opensBeforeMinutes / 60),
                                            deadlineAfterMinutes: String(category.deadlineAfterMinutes / 60),
                                            remindBeforeMinutes: String(category.remindBeforeMinutes / 60),
                                        }}
                                        submitLabel="Simpan"
                                        busy={busy}
                                        onSubmit={(input) => save(category.id, input)}
                                        onCancel={() => setEditingId(null)}
                                    />
                                </div>
                            ) : (
                                <div className="flex items-center justify-between gap-3">
                                    <p className="min-w-0 break-words text-sm font-medium text-slate-900">{category.name}</p>
                                    <div className="flex shrink-0 items-center gap-1">
                                        <IconButton
                                            label={`Ubah aturan ${category.name}`}
                                            disabled={busy}
                                            onClick={() => setEditingId(category.id)}
                                        >
                                            <Pencil className="size-4" aria-hidden="true" />
                                        </IconButton>
                                        <IconButton
                                            label={`Hapus kategori ${category.name}`}
                                            tone="danger"
                                            disabled={busy}
                                            onClick={() => onDelete(category)}
                                        >
                                            <Trash2 className="size-4" aria-hidden="true" />
                                        </IconButton>
                                    </div>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </section>

            <p className="flex gap-2 rounded-lg bg-sky-50 p-3 text-xs leading-relaxed text-slate-700">
                <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                    Aturan jadwal berlaku untuk jadwal yang dibuat sesudah diubah; jadwal yang sudah ada tidak
                    berubah. Jam selesai yang lebih kecil dari jam masuk berarti selesai keesokan harinya.
                </span>
            </p>
        </div>
    );
}