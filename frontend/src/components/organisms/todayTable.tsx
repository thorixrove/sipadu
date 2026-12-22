import StatusBadge from '@/components/atoms/statusBadge';
import { formatPhone, formatTimeWit } from '@/lib/date';
import type { DashboardItem } from '@/types/report';

interface TodayTableProps {
    items: DashboardItem[];
    loading: boolean;
}

const headCell =
    'px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600';
const cell = 'px-3 py-2.5 text-sm text-slate-800 whitespace-nowrap';

export default function TodayTable({ items, loading }: TodayTableProps) {
    return (
        <div
            className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
            aria-busy={loading}
        >
            <table className="min-w-full divide-y divide-slate-200">
                <caption className="sr-only">Daftar petugas yang berjaga</caption>
                <thead className="bg-slate-100">
                    <tr>
                        <th scope="col" className={headCell}>
                            No
                        </th>
                        <th scope="col" className={headCell}>
                            Nama Petugas
                        </th>
                        <th scope="col" className={headCell}>
                            Kategori
                        </th>
                        <th scope="col" className={headCell}>
                            Nomor WA
                        </th>
                        <th scope="col" className={headCell}>
                            Jam Masuk
                        </th>
                        <th scope="col" className={headCell}>
                            Status
                        </th>
                    </tr>
                </thead>
                <tbody
                    className={loading ? 'divide-y divide-slate-100 opacity-60' : 'divide-y divide-slate-100'}
                >
                    {items.length === 0 && (
                        <tr>
                            <td colSpan={6} className="px-3 py-8 text-center text-sm text-slate-500">
                                {loading ? 'Memuat...' : 'Tidak ada petugas yang berjaga pada tanggal ini.'}
                            </td>
                        </tr>
                    )}
                    {items.map((item, index) => (
                        <tr key={item.id}>
                            <td className={cell}>{index + 1}</td>
                            <td className={`${cell} font-medium`}>{item.name}</td>
                            <td className={cell}>{item.category}</td>
                            <td className={cell}>{formatPhone(item.phone)}</td>
                            <td className={cell}>{item.checkedInAt ? formatTimeWit(item.checkedInAt) : '-'}</td>
                            <td className={cell}>
                                <StatusBadge status={item.status} />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}