import { ChevronLeft, ChevronRight } from 'lucide-react';
import IconButton from '@/components/atoms/iconButton';
import type { PageMeta } from '@/types/common';

interface PaginationProps {
    meta: PageMeta;
    onChange: (page: number) => void;
}

export default function Pagination({ meta, onChange }: PaginationProps) {
    const { page, limit, total, totalPages } = meta;
    const from = total === 0 ? 0 : (page - 1) * limit + 1;
    const to = Math.min(page * limit, total);

    return (
        <div className="flex flex-col items-center justify-between gap-2 text-sm text-slate-600 sm:flex-row">
            <p>
                Menampilkan {from}-{to} dari {total} data
            </p>
            <div className="flex items-center gap-1">
                <IconButton
                    label="Halaman sebelumnya"
                    disabled={page <= 1}
                    onClick={() => onChange(page - 1)}
                >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                </IconButton>
                <span className="px-2">
                    Halaman {page} dari {Math.max(totalPages, 1)}
                </span>
                <IconButton
                    label="Halaman berikutnya"
                    disabled={page >= totalPages}
                    onClick={() => onChange(page + 1)}
                >
                    <ChevronRight className="size-5" aria-hidden="true" />
                </IconButton>
            </div>
        </div>
    );
}