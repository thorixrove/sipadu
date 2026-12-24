'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import IconButton from '@/components/atoms/iconButton';
import type { Category } from '@/types/category';

interface CategoryManagerProps {
    categories: Category[];
    onDelete: (category: Category) => void;
    busy: boolean;
    error: string | null;
}

export default function CategoryManager({ categories, onDelete, busy, error }: CategoryManagerProps) {
    const router = useRouter();

    return (
        <div className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900">
                    Daftar kategori <span className="font-normal text-slate-500">({categories.length})</span>
                </h3>
                <Button onClick={() => router.push('/admin/petugas/kategori/tambah')}>
                    <Plus className="size-4" aria-hidden="true" />
                    Tambah Kategori
                </Button>
            </div>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                {categories.length === 0 && (
                    <li className="px-4 py-4 text-center text-sm text-slate-500">Belum ada kategori.</li>
                )}
                {categories.map((category) => (
                    <li key={category.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                            <p className="break-words text-sm font-medium text-slate-900">{category.name}</p>
                            <p className="text-xs text-slate-500">
                                {category.startTime} - {category.endTime} WIT, {category.shiftSize} petugas per hari
                            </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                            <IconButton
                                label={`Ubah aturan ${category.name}`}
                                disabled={busy}
                                onClick={() => router.push(`/admin/petugas/kategori/${category.id}`)}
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
                    </li>
                ))}
            </ul>
        </div>
    );
}