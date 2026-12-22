'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Modal from '@/components/molecules/modal';
import PageLoader from '@/components/molecules/pageLoader';
import Pagination from '@/components/molecules/pagination';
import PetugasDetailPanel from '@/components/organisms/petugasDetailPanel';
import RecapFilters, { type RecapFilterValues } from '@/components/organisms/recapFilters';
import RecapTable from '@/components/organisms/recapTable';
import AdminLayout from '@/components/templates/adminLayout';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useLogout } from '@/hooks/useLogout';
import { useRecap } from '@/hooks/useRecap';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { todayWit } from '@/lib/date';
import { downloadBlob } from '@/lib/download';
import { errorMessage } from '@/lib/errorMessage';
import { recapFilename, reportService } from '@/lib/reportService';
import type { RecapParams, RecapRow } from '@/types/report';
import { useCategories } from '@/hooks/useCategories';

const PAGE_SIZE = 10;
const pad = (value: number) => String(value).padStart(2, '0');

function initialFilters(): RecapFilterValues {
    const today = todayWit();
    const month = Number(today.slice(5, 7));
    return {
        scope: 'monthly',
        year: Number(today.slice(0, 4)),
        month,
        quarter: Math.ceil(month / 3),
        categoryId: '',
        searchInput: '',
    };
}

// Bulan yang pertama kali ditampilkan pada kalender detail, mengikuti rekap yang sedang dilihat.
function detailPeriod({ scope, year, month, quarter }: RecapParams): string {
    if (scope === 'monthly') return `${year}-${pad(month)}`;
    if (scope === 'quarterly') return `${year}-${pad((quarter - 1) * 3 + 1)}`;
    const today = todayWit();
    return today.startsWith(String(year)) ? today.slice(0, 7) : `${year}-01`;
}

export default function RecapPage() {
    const { user, error: authError } = useRequireAuth({ role: 'ADMIN' });
    const logout = useLogout();

    const [filters, setFilters] = useState(initialFilters);
    const [page, setPage] = useState(1);
    const [detail, setDetail] = useState<RecapRow | null>(null);
    const [exporting, setExporting] = useState(false);
    const [exportError, setExportError] = useState<string | null>(null);

    const search = useDebouncedValue(filters.searchInput.trim(), 350);
    const { scope, year, month, quarter, categoryId } = filters;
    const params: RecapParams = {
        scope,
        year,
        month,
        quarter,
        search: search || undefined,
        categoryId: categoryId || undefined,
    };
    const recap = useRecap(params, page, PAGE_SIZE);
    const categories = useCategories();

    function change(changes: Partial<RecapFilterValues>) {
        setFilters((current) => ({ ...current, ...changes }));
        setPage(1);
    }

    async function handleExport() {
        setExporting(true);
        setExportError(null);
        try {
            // Ekspor memuat rekap lengkap periode ini untuk kategori yang dipilih (tidak terpengaruh kolom pencarian).
            const exportParams: RecapParams = {
                scope,
                year,
                month,
                quarter,
                categoryId: categoryId || undefined,
            };
            downloadBlob(await reportService.exportRecap(exportParams), recapFilename(exportParams));
        } catch (caught) {
            setExportError(`Gagal mengunduh file Excel. ${errorMessage(caught)}`);
        } finally {
            setExporting(false);
        }
    }

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    const data = recap.data;

    return (
        <AdminLayout userName={user.name} onLogout={logout}>
            <div className="mx-auto max-w-6xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold text-primary">Rekap Jadwal</h1>
                    <Button variant="accent" onClick={handleExport} loading={exporting}>
                        <Download className="size-4" aria-hidden="true" />
                        Excel
                    </Button>
                </div>

                {exportError && <Alert>{exportError}</Alert>}
                {recap.error && <Alert>{recap.error}</Alert>}

                <section
                    className="space-y-4 rounded-xl bg-white p-4 shadow-sm sm:p-5"
                    aria-labelledby="recap-title"
                >
                    <div>
                        <h2 id="recap-title" className="text-lg font-semibold text-slate-900">
                            Rekap {data?.label ?? ''}
                        </h2>
                    </div>
                    <RecapFilters
                        values={filters}
                        currentYear={Number(todayWit().slice(0, 4))}
                        categories={categories.categories}
                        onChange={change}
                    />
                    <RecapTable
                        rows={data?.items ?? []}
                        offset={(page - 1) * PAGE_SIZE}
                        loading={recap.loading}
                        onViewDetail={setDetail}
                    />
                    {data && <Pagination meta={data.meta} onChange={setPage} />}
                </section>
            </div>

            <Modal open={detail !== null} title="Detail Petugas" onClose={() => setDetail(null)}>
                {detail && (
                    <PetugasDetailPanel
                        key={detail.userId}
                        userId={detail.userId}
                        initialPeriod={detailPeriod(params)}
                    />
                )}
            </Modal>
        </AdminLayout>
    );
}