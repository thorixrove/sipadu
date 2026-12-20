'use client';

import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import type { PetugasCredentials } from '@/types/petugas';

interface CredentialsPanelProps {
    // Kalimat sukses di bagian atas, misalnya "Budi berhasil ditambahkan.".
    message: string;
    credentials: PetugasCredentials;
    onClose: () => void;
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

// Menampilkan username dan password awal sekali saja (akun baru atau reset password).
export default function CredentialsPanel({ message, credentials, onClose }: CredentialsPanelProps) {
    return (
        <div className="space-y-4">
            <Alert variant="success">{message}</Alert>
            <div className="space-y-2">
                <CopyRow label="Username (email)" value={credentials.user.username} />
                <CopyRow label="Password awal" value={credentials.initialPassword} />
            </div>
            {credentials.whatsapp === 'TERKIRIM' ? (
                <p className="text-xs text-green-700">
                    Pesan password sudah diproses sistem notifikasi (lihat menu Notifikasi).
                </p>
            ) : (
                <p className="text-xs font-medium text-danger">
                    Pengiriman lewat WhatsApp gagal. Sampaikan username dan password di atas secara
                    manual.
                </p>
            )}
            <p className="text-xs text-slate-600">
                Password hanya ditampilkan sekali dan tidak bisa dilihat lagi setelah jendela ini
                ditutup. Petugas wajib menggantinya saat login pertama.
            </p>
            <div className="flex justify-end">
                <Button onClick={onClose}>Selesai</Button>
            </div>
        </div>
    );
}