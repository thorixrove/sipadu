'use client';

import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import FormField from '@/components/molecules/formField';
import SelectField from '@/components/molecules/selectField';
import { formatPhone } from '@/lib/date';
import { isValidEmail } from '@/lib/validateEmail';
import type { Category } from '@/types/category';
import type { PublicUser } from '@/types/user';

export interface PetugasFormValues {
    name: string;
    phone: string;
    email: string;
    categoryId: string;
    isActive: boolean;
}

interface PetugasFormProps {
    // Bila "user" diisi, form berubah menjadi mode edit.
    user?: PublicUser;
    categories: Category[];
    onSubmit: (values: PetugasFormValues) => void | Promise<void>;
    loading: boolean;
    error: string | null;
}

type FormErrors = Partial<Record<'name' | 'phone' | 'email' | 'categoryId', string>>;

function validate(values: PetugasFormValues): FormErrors {
    const errors: FormErrors = {};
    if (!values.name) errors.name = 'Nama lengkap wajib diisi.';
    if (!values.phone) errors.phone = 'Nomor HP wajib diisi.';
    else if (!/^[\d+\s-]{8,20}$/.test(values.phone)) errors.phone = 'Nomor HP tidak valid.';
    if (!values.email) errors.email = 'Email wajib diisi.';
    else if (!isValidEmail(values.email)) errors.email = 'Format email tidak valid.';
    if (!values.categoryId) errors.categoryId = 'Kategori wajib dipilih.';
    return errors;
}

export default function PetugasForm({ user, categories, onSubmit, loading, error }: PetugasFormProps) {
    const editing = Boolean(user);
    const [name, setName] = useState(user?.name ?? '');
    const [phone, setPhone] = useState(user ? formatPhone(user.phone) : '');
    const [email, setEmail] = useState(user?.username ?? '');
    const [categoryId, setCategoryId] = useState(user?.category?.id ?? '');
    const [isActive, setIsActive] = useState(user?.isActive ?? true);
    const [errors, setErrors] = useState<FormErrors>({});

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const values: PetugasFormValues = {
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim(),
            categoryId,
            isActive,
        };
        const found = validate(values);
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        void onSubmit(values);
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <FormField
                id="petugas-name"
                label="Nama Lengkap"
                autoComplete="off"
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={errors.name}
                disabled={loading}
            />
            <FormField
                id="petugas-phone"
                label="Nomor HP"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="081234567890"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                error={errors.phone}
                disabled={loading}
            />
            <FormField
                id="petugas-email"
                label="Email (dipakai sebagai username)"
                type="email"
                autoComplete="off"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={errors.email}
                disabled={loading}
            />
            <SelectField
                id="petugas-category"
                label="Kategori"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                error={errors.categoryId}
                disabled={loading}
            >
                <option value="">Pilih kategori</option>
                {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                        {category.name}
                    </option>
                ))}
            </SelectField>
            {editing && (
                <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(event) => setIsActive(event.target.checked)}
                        disabled={loading}
                        className="size-4 rounded border-slate-300 accent-primary"
                    />
                    Akun aktif (petugas nonaktif tidak bisa login dan tidak masuk jadwal baru)
                </label>
            )}
            <div className="flex justify-end">
                <Button type="submit" variant="accent" loading={loading}>
                    {editing ? 'Simpan' : 'Tambah'}
                </Button>
            </div>
        </form>
    );
}