'use client';

import { RefreshCw, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Select from '@/components/atoms/select';
import Modal from '@/components/molecules/modal';
import PageLoader from '@/components/molecules/pageLoader';
import Pagination from '@/components/molecules/pagination';
import NotificationStatusCard from '@/components/organisms/notificationStatusCard';
import NotificationsTable from '@/components/organisms/notificationsTable';
import AdminLayout from '@/components/templates/adminLayout';
import { useLogout } from '@/hooks/useLogout';
import { useNotificationStatus } from '@/hooks/useNotificationStatus';
import { useNotifications } from '@/hooks/useNotifications';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useScheduleActions } from '@/hooks/useScheduleActions';
import { formatDateTimeWit } from '@/lib/dateTime';
import { notificationService } from '@/lib/notificationService';
import type { NotificationFilters, NotificationItem } from '@/types/notification';

const PAGE_SIZE = 10;

export default function NotificationsPage() {
    const { user, error: authError } = useRequireAuth({ role: 'ADMIN' });
    const logout = useLogout();
    const router = useRouter();

    const [filters, setFilters] = useState<NotificationFilters>({ status: '', type: '' });
    const [page, setPage] = useState(1);
    const [viewing, setViewing] = useState<NotificationItem | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const list = useNotifications(filters, page, PAGE_SIZE);
    const status = useNotificationStatus();
    const actions = useScheduleActions(() => {
        list.reload();
        status.reload();
    });

    function changeFilters(changes: Partial<NotificationFilters>) {
        setFilters((current) => ({ ...current, ...changes }));
        setPage(1);
    }

    function handleRefresh() {
        setNotice(null);
        list.reload();
        status.reload();
    }

    async function handleRetry(item: NotificationItem) {
        setNotice(null);
        const done = await actions.run(() => notificationService.retry(item.id));
        if (done)
            setNotice('Notifikasi dimasukkan kembali ke antrean dan akan dikirim otomatis pada putaran berikutnya (maksimal 5 menit).');
    }

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    const data = list.data;

    return (
        <AdminLayout userName={user.name} onLogout={logout}>
            <div className="mx-auto max-w-6xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-primary">Notifikasi WhatsApp</h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Pesan dikirim otomatis oleh sistem setiap 5 menit. Tidak perlu diproses manual.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" onClick={() => router.push('/admin/notifikasi/pengaturan')}>
                            <Settings className="size-4" aria-hidden="true" />
                            Pengaturan Pesan
                        </Button>
                        <Button variant="secondary" onClick={handleRefresh} loading={list.loading}>
                            <RefreshCw className="size-4" aria-hidden="true" />
                            Muat Ulang
                        </Button>
                    </div>
                </div>

                {notice && <Alert variant="success">{notice}</Alert>}
                {actions.error && <Alert>{actions.error}</Alert>}
                {status.error && <Alert>{status.error}</Alert>}
                {list.error && <Alert>{list.error}</Alert>}
                {status.data && <NotificationStatusCard info={status.data} />}

                <section
                    className="space-y-4 rounded-xl bg-white p-4 shadow-sm sm:p-5"
                    aria-labelledby="history-title"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 id="history-title" className="text-lg font-semibold text-slate-900">
                            Riwayat Notifikasi
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            <Select
                                aria-label="Filter status"
                                className="w-auto"
                                value={filters.status}
                                onChange={(event) =>
                                    changeFilters({ status: event.target.value as NotificationFilters['status'] })
                                }
                            >
                                <option value="">Semua status</option>
                                <option value="PENDING">Dalam Antrean</option>
                                <option value="SENT">Terkirim</option>
                                <option value="FAILED">Gagal</option>
                            </Select>
                            <Select
                                aria-label="Filter jenis"
                                className="w-auto"
                                value={filters.type}
                                onChange={(event) =>
                                    changeFilters({ type: event.target.value as NotificationFilters['type'] })
                                }
                            >
                                <option value="">Semua jenis</option>
                                <option value="JADWAL_PRIBADI">Jadwal (pribadi)</option>
                                <option value="JADWAL_GRUP">Jadwal (grup)</option>
                                <option value="PASSWORD_AWAL">Password awal</option>
                                <option value="IZIN_ADMIN">Pengajuan izin (admin)</option>
                                <option value="JADWAL_PENGGANTI">Penunjukan pengganti</option>
                                <option value="PLOTTING_ADMIN">Plotting otomatis (admin)</option>
                                <option value="JADWAL_TUKAR">Tukar jadwal (petugas)</option>
                            </Select>
                        </div>
                    </div>

                    <NotificationsTable
                        items={data?.items ?? []}
                        loading={list.loading}
                        onView={setViewing}
                        onRetry={handleRetry}
                    />
                    {data && <Pagination meta={data.meta} onChange={setPage} />}
                </section>
            </div>

            <Modal open={viewing !== null} title="Isi Pesan" onClose={() => setViewing(null)}>
                {viewing && (
                    <div className="space-y-3">
                        <p className="text-xs text-slate-500">
                            Dicatat {formatDateTimeWit(viewing.createdAt)} WIT
                        </p>
                        <pre className="whitespace-pre-wrap break-words rounded-lg bg-slate-100 p-3 font-sans text-sm text-slate-900">
                            {viewing.message}
                        </pre>
                        {viewing.error && <Alert>{viewing.error}</Alert>}
                    </div>
                )}
            </Modal>
        </AdminLayout>
    );
}