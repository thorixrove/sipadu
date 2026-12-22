import { Eye } from 'lucide-react';
import IconButton from '@/components/atoms/iconButton';
import { cn } from '@/lib/cn';
import type { RecapRow } from '@/types/report';

interface RecapTableProps {
    rows: RecapRow[];
    offset: number;
    loading: boolean;
    onViewDetail: (row: RecapRow) => void;
}

const headCell =
    'px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-slate-600';
const cell = 'px-3 py-2.5 text-center text-sm text-slate-800 whitespace-nowrap';

function Count({ value, tone }: { value: number; tone?: string }) {
    return <span className={cn(value > 0 && tone, value === 0 && 'text-slate-400')}>{value}</span>;
}

export default function RecapTable({ rows, offset, loading, onViewDetail }: RecapTableProps) {
    return (
        <div className="overflow-x-auto rounded-lg border border-slate-200" aria-busy={loading}>
            <table className="min-w-full divide-y divide-slate-200">
                <caption className="sr-only">Rekap jadwal petugas</caption>
                <thead className="bg-slate-100">
                    <tr>
                        <th scope="col" className={headCell}>
                            No
                        </th>
                        <th scope="col" className={`${headCell} text-left`}>
                            Nama Petugas
                        </th>
                        <th scope="col" className={`${headCell} text-left`}>
                            Kategori
                        </th>
                        <th scope="col" className={headCell}>
                            Total Jadwal
                        </th>
                        <th scope="col" className={headCell}>
                            Hadir
                        </th>
                        <th scope="col" className={headCell}>
                            Izin
                        </th>
                        <th scope="col" className={headCell}>
                            Tidak Hadir
                        </th>
                        <th scope="col" className={headCell}>
                            Belum Konfirmasi
                        </th>
                        <th scope="col" className={headCell}>
                            Detail
                        </th>
                    </tr>
                </thead>
                <tbody
                    className={loading ? 'divide-y divide-slate-100 opacity-60' : 'divide-y divide-slate-100'}
                >
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={9} className="px-3 py-10 text-center text-sm text-slate-500">
                                {loading ? 'Memuat rekap...' : 'Tidak ada data pada periode ini.'}
                            </td>
                        </tr>
                    )}
                    {rows.map((row, index) => (
                        <tr key={row.userId} className="hover:bg-slate-50">
                            <td className={cell}>{offset + index + 1}</td>
                            <td className={`${cell} text-left font-medium`}>{row.name}</td>
                            <td className={`${cell} text-left`}>{row.category ?? '-'}</td>
                            <td className={cell}>{row.total}</td>
                            <td className={cell}>
                                <Count value={row.hadir} tone="font-semibold text-green-700" />
                            </td>
                            <td className={cell}>
                                <Count value={row.izin} tone="font-semibold text-orange-600" />
                            </td>
                            <td className={cell}>
                                <Count value={row.tidakHadir} tone="font-semibold text-danger" />
                            </td>
                            <td className={cell}>
                                <Count value={row.menunggu} tone="text-slate-700" />
                            </td>
                            <td className={cell}>
                                <IconButton label={`Lihat detail ${row.name}`} onClick={() => onViewDetail(row)}>
                                    <Eye className="size-4" aria-hidden="true" />
                                </IconButton>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}