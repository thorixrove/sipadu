'use client';

import { Download } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import SelectField from '@/components/molecules/selectField';
import type { Category } from '@/types/category';
import type { ImportResult } from '@/types/petugas';

interface ImportPetugasPanelProps {
    categories: Category[];
    onSubmit: (file: File, categoryId: string) => void | Promise<void>;
    onDownloadTemplate: () => void;
    onClose: () => void;
    loading: boolean;
    error: string | null;
    result: ImportResult | null;
}

function Result({ result, onClose }: { result: ImportResult; onClose: () => void }) {
    return (
        <div className="space-y-4">
            <Alert variant={result.created > 0 ? 'success' : 'error'}>
                {result.created} dari {result.totalRows} baris berhasil ditambahkan.
                {result.whatsapp === 'DIPROSES' && ' Password awal sedang dikirim ke WhatsApp petugas.'}
            </Alert>
            {result.failed.length > 0 && (
                <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-800">Baris yang gagal:</p>
                    <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg bg-slate-100 p-3 text-xs text-slate-700">
                        {result.failed.map((item) => (
                            <li key={`${item.row}-${item.reason}`}>
                                Baris {item.row}: {item.reason}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <div className="flex justify-end">
                <Button onClick={onClose}>Selesai</Button>
            </div>
        </div>
    );
}

export default function ImportPetugasPanel({
    categories,
    onSubmit,
    onDownloadTemplate,
    onClose,
    loading,
    error,
    result,
}: ImportPetugasPanelProps) {
    const [categoryId, setCategoryId] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [formError, setFormError] = useState<string | null>(null);

    if (result) return <Result result={result} onClose={onClose} />;

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!categoryId) return setFormError('Pilih kategori untuk semua petugas di file ini.');
        if (!file) return setFormError('Pilih file Excel (.xlsx) terlebih dahulu.');
        setFormError(null);
        void onSubmit(file, categoryId);
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {(formError ?? error) && <Alert>{formError ?? error}</Alert>}
            <p className="text-sm text-slate-600">
                Kolom file: <strong>Nama</strong>, <strong>Nomor HP</strong>, <strong>Email</strong>.
                Maksimal 200 baris. Semua petugas dalam satu file masuk ke kategori yang sama.
            </p>
            <Button variant="secondary" onClick={onDownloadTemplate}>
                <Download className="size-4" aria-hidden="true" />
                Unduh Template
            </Button>
            <SelectField
                id="import-category"
                label="Kategori"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                disabled={loading}
            >
                <option value="">Pilih kategori</option>
                {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                        {category.name}
                    </option>
                ))}
            </SelectField>
            <div className="space-y-1.5">
                <label htmlFor="import-file" className="block text-sm font-medium text-slate-700">
                    File Excel (.xlsx)
                </label>
                <input
                    id="import-file"
                    type="file"
                    accept=".xlsx"
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    disabled={loading}
                    className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-200 file:px-3 file:py-2 file:text-sm file:font-medium"
                />
            </div>
            <div className="flex justify-end">
                <Button type="submit" loading={loading}>
                    Import
                </Button>
            </div>
        </form>
    );
}