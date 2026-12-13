'use client';

import { Play } from 'lucide-react';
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

    async function handleRun() {
        setNotice(null);
        const result = await actions.run(() => notificationService.run());
        if (result) {
            setNotice(
                `Selesai: ${result.planned} notifikasi dibuat, ${result.sent} terkirim, ${result.failed} gagal.`,
            );
        }
    }

    async function handleRetry(item: NotificationItem) {
        setNotice(null);
        const done = await actions.run(() => notificationService.retry(item.id));
        if (done)
            setNotice('Notifikasi dimasukkan kembali ke antrean. Klik "Proses Sekarang" untuk mengirim.');
    }

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    const data = list.data;

    return (
        <AdminLayout userName={user.name} onLogout={logout}>
            <div className="mx-auto max-w-6xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold text-primary">Notifikasi WhatsApp</h1>
                    <Button onClick={handleRun} loading={actions.busy}>
                        <Play className="size-4" aria-hidden="true" />
                        Proses Sekarang
                    </Button>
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
                                <option value="PENDING">Menunggu</option>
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