import { ChevronLeft, ChevronRight } from 'lucide-react';
import IconButton from '@/components/atoms/iconButton';
import { cn } from '@/lib/cn';
import { buildPageList } from '@/lib/pageList';
import type { PageMeta } from '@/types/common';

interface PaginationProps {
    meta: PageMeta;
    onChange: (page: number) => void;
}

// Paginasi bernomor: "Menampilkan 1-10 dari 50 data", tombol sebelumnya/berikutnya, dan nomor halaman.
export default function Pagination({ meta, onChange }: PaginationProps) {
    const { page, limit, total, totalPages } = meta;
    const from = total === 0 ? 0 : (page - 1) * limit + 1;
    const to = Math.min(page * limit, total);

    return (
        <nav
            aria-label="Navigasi halaman"
            className="flex flex-col items-center justify-between gap-2 text-sm text-slate-600 sm:flex-row"
        >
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
                {buildPageList(page, totalPages).map((item) =>
                    typeof item === 'number' ? (
                        <button
                            key={item}
                            type="button"
                            aria-label={`Halaman ${item}`}
                            aria-current={item === page ? 'page' : undefined}
                            onClick={() => onChange(item)}
                            className={cn(
                                'flex size-8 items-center justify-center rounded-full border text-xs font-medium',
                                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                                item === page
                                    ? 'border-primary bg-primary text-white'
                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
                            )}
                        >
                            {item}
                        </button>
                    ) : (
                        <span key={item} aria-hidden="true" className="px-1 text-slate-400">
                            ...
                        </span>
                    ),
                )}
                <IconButton
                    label="Halaman berikutnya"
                    disabled={page >= totalPages}
                    onClick={() => onChange(page + 1)}
                >
                    <ChevronRight className="size-5" aria-hidden="true" />
                </IconButton>
            </div>
        </nav>
    );
}