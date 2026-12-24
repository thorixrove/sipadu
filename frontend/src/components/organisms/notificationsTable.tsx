import { Eye, RotateCcw } from 'lucide-react';
import IconButton from '@/components/atoms/iconButton';
import NotificationStatusBadge from '@/components/atoms/notificationStatusBadge';
import { formatPhone } from '@/lib/date';
import { formatDateTimeWit } from '@/lib/dateTime';
import type { NotificationItem, NotificationType } from '@/types/notification';

interface NotificationsTableProps {
    items: NotificationItem[];
    loading: boolean;
    onView: (item: NotificationItem) => void;
    onRetry: (item: NotificationItem) => void;
}

const TYPE_LABEL: Record<NotificationType, string> = {
    JADWAL_PRIBADI: 'Jadwal (pribadi)',
    JADWAL_GRUP: 'Jadwal (grup)',
    PASSWORD_AWAL: 'Password awal',
    IZIN_ADMIN: 'Pengajuan izin (admin)',
    JADWAL_PENGGANTI: 'Penunjukan pengganti',
    PLOTTING_ADMIN: 'Plotting otomatis (admin)',
    JADWAL_TUKAR: 'Tukar jadwal (petugas)',
};

const headCell =
    'px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600';
const cell = 'px-3 py-2.5 text-sm text-slate-800 whitespace-nowrap';

// Nomor WhatsApp (62...) ditampilkan dalam format lokal; ID grup apa adanya.
function targetLabel(item: NotificationItem): string {
    return item.type === 'JADWAL_GRUP' ? item.target : formatPhone(item.target);
}

export default function NotificationsTable({
    items,
    loading,
    onView,
    onRetry,
}: NotificationsTableProps) {
    return (
        <div className="overflow-x-auto rounded-lg border border-slate-200" aria-busy={loading}>
            <table className="min-w-full divide-y divide-slate-200">
                <caption className="sr-only">Riwayat notifikasi WhatsApp</caption>
                <thead className="bg-slate-100">
                    <tr>
                        <th scope="col" className={headCell}>
                            Waktu (WIT)
                        </th>
                        <th scope="col" className={headCell}>
                            Jenis
                        </th>
                        <th scope="col" className={headCell}>
                            Tujuan
                        </th>
                        <th scope="col" className={headCell}>
                            Penerima
                        </th>
                        <th scope="col" className={headCell}>
                            Status
                        </th>
                        <th scope="col" className={headCell}>
                            Percobaan
                        </th>
                        <th scope="col" className={headCell}>
                            Aksi
                        </th>
                    </tr>
                </thead>
                <tbody
                    className={loading ? 'divide-y divide-slate-100 opacity-60' : 'divide-y divide-slate-100'}
                >
                    {items.length === 0 && (
                        <tr>
                            <td colSpan={7} className="px-3 py-10 text-center text-sm text-slate-500">
                                {loading ? 'Memuat notifikasi...' : 'Belum ada notifikasi.'}
                            </td>
                        </tr>
                    )}
                    {items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50">
                            <td className={cell}>{formatDateTimeWit(item.createdAt)}</td>
                            <td className={cell}>{TYPE_LABEL[item.type]}</td>
                            <td className={cell}>{targetLabel(item)}</td>
                            <td className={cell}>{item.user?.name ?? '-'}</td>
                            <td className={cell}>
                                <NotificationStatusBadge status={item.status} />
                            </td>
                            <td className={cell}>{item.attempts}</td>
                            <td className={cell}>
                                <div className="flex items-center gap-1">
                                    <IconButton
                                        label={`Lihat pesan ${TYPE_LABEL[item.type]} ke ${targetLabel(item)}`}
                                        onClick={() => onView(item)}
                                    >
                                        <Eye className="size-4" aria-hidden="true" />
                                    </IconButton>
                                    {item.status === 'FAILED' && item.type !== 'PASSWORD_AWAL' && (
                                        <IconButton
                                            label={`Kirim ulang ke ${targetLabel(item)}`}
                                            onClick={() => onRetry(item)}
                                        >
                                            <RotateCcw className="size-4" aria-hidden="true" />
                                        </IconButton>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}