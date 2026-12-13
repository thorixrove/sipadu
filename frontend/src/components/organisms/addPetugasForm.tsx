'use client';

import { Check, Copy } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import FormField from '@/components/molecules/formField';
import type { CreatedPetugas, CreatePetugasInput } from '@/types/user';

interface AddPetugasFormProps {
    onSubmit: (input: CreatePetugasInput) => void | Promise<void>;
    loading: boolean;
    error: string | null;
    created: CreatedPetugas | null;
    onClose: () => void;
}

interface FormErrors {
    name?: string;
    phone?: string;
    email?: string;
}

function CopyRow({ label, value }: { label: string; value: string }) {
    const [copied, setCopied] = useState(false);

    async function copy() {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Salin manual bila clipboard diblokir browser.
        }
    }

    return (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-100 px-3 py-2">
            <div className="min-w-0">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="truncate font-mono text-sm font-semibold text-slate-900">{value}</p>
            </div>
            <button
                type="button"
                onClick={copy}
                aria-label={`Salin ${label}`}
                className="rounded p-1.5 text-slate-600 hover:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
                {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
            </button>
        </div>
    );
}

function Credentials({ created, onClose }: { created: CreatedPetugas; onClose: () => void }) {
    return (
        <div className="space-y-4">
            <Alert variant="success">{created.user.name} berhasil ditambahkan.</Alert>
            <div className="space-y-2">
                <CopyRow label="Username (email)" value={created.user.username} />
                <CopyRow label="Password awal" value={created.initialPassword} />
            </div>
            {created.whatsapp === 'TERKIRIM' ? (
                <p className="text-xs text-green-700">
                    Pesan password awal sudah diproses sistem notifikasi (lihat menu Notifikasi).
                </p>
            ) : (
                <p className="text-xs font-medium text-danger">
                    Pengiriman lewat WhatsApp gagal. Sampaikan username dan password di atas secara manual.
                </p>
            )}
            <p className="text-xs text-slate-600">
                Salin dan sampaikan ke petugas sekarang. Password awal hanya ditampilkan sekali, dan petugas
                wajib menggantinya saat login pertama.
            </p>
            <div className="flex justify-end">
                <Button onClick={onClose}>Selesai</Button>
            </div>
        </div>
    );
}

function validate(name: string, phone: string, email: string): FormErrors {
    const errors: FormErrors = {};
    if (!name.trim()) errors.name = 'Nama lengkap wajib diisi.';
    if (!phone.trim()) errors.phone = 'Nomor HP wajib diisi.';
    else if (!/^[\d+\s-]{8,20}$/.test(phone.trim())) errors.phone = 'Nomor HP tidak valid.';
    if (!email.trim()) errors.email = 'Email wajib diisi.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Format email tidak valid.';
    return errors;
}

export default function AddPetugasForm({
    onSubmit,
    loading,
    error,
    created,
    onClose,
}: AddPetugasFormProps) {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [errors, setErrors] = useState<FormErrors>({});

    if (created) return <Credentials created={created} onClose={onClose} />;

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const found = validate(name, phone, email);
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        void onSubmit({
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim(),
        });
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
            <div className="flex justify-end">
                <Button type="submit" variant="accent" loading={loading}>
                    Tambah
                </Button>
            </div>
        </form>
    );
}