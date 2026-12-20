'use client';

import { Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import IconButton from '@/components/atoms/iconButton';
import Input from '@/components/atoms/input';
import type { Category } from '@/types/category';

interface CategoryManagerProps {
    categories: Category[];
    onAdd: (name: string) => Promise<boolean>;
    onDelete: (category: Category) => void;
    busy: boolean;
    error: string | null;
}

export default function CategoryManager({
    categories,
    onAdd,
    onDelete,
    busy,
    error,
}: CategoryManagerProps) {
    const [name, setName] = useState('');

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!name.trim()) return;
        if (await onAdd(name.trim())) setName('');
    }

    return (
        <div className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <form onSubmit={handleSubmit} className="flex gap-2">
                <Input
                    aria-label="Nama kategori baru"
                    placeholder="Nama kategori baru"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    disabled={busy}
                />
                <Button type="submit" loading={busy}>
                    Tambah
                </Button>
            </form>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {categories.length === 0 && (
                    <li className="px-3 py-4 text-center text-sm text-slate-500">Belum ada kategori.</li>
                )}
                {categories.map((category) => (
                    <li key={category.id} className="flex items-center justify-between gap-3 px-3 py-2">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{category.name}</p>
                            <p className="text-xs text-slate-500">{category.petugasCount} petugas</p>
                        </div>
                        <IconButton
                            label={
                                category.petugasCount > 0
                                    ? `${category.name} masih dipakai, tidak bisa dihapus`
                                    : `Hapus kategori ${category.name}`
                            }
                            tone="danger"
                            disabled={category.petugasCount > 0 || busy}
                            onClick={() => onDelete(category)}
                        >
                            <Trash2 className="size-4" aria-hidden="true" />
                        </IconButton>
                    </li>
                ))}
            </ul>
        </div>
    );
}