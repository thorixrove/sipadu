import { Camera, Pencil, Trash2 } from 'lucide-react';
import IconButton from '@/components/atoms/iconButton';
import StatusBadge from '@/components/atoms/statusBadge';
import { formatDateLong, formatPhone, formatTimeWit } from '@/lib/date';
import type { ScheduleRow } from '@/types/schedule';

interface ScheduleTableProps {
    rows: ScheduleRow[];
    // Jumlah baris di halaman-halaman sebelumnya, untuk nomor urut.
    offset: number;
    loading: boolean;
    onReplace: (row: ScheduleRow) => void;
    onDelete: (row: ScheduleRow) => void;
}

const headCell =
    'px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600';
const cell = 'px-3 py-2.5 text-sm text-slate-800 whitespace-nowrap';

export default function ScheduleTable({
    rows,
    offset,
    loading,
    onReplace,
    onDelete,
}: ScheduleTableProps) {
    return (
        <div className="overflow-x-auto rounded-lg border border-slate-200" aria-busy={loading}>
            <table className="min-w-full divide-y divide-slate-200">
                <caption className="sr-only">Daftar jadwal petugas</caption>
                <thead className="bg-slate-100">
                    <tr>
                        <th scope="col" className={headCell}>
                            No
                        </th>
                        <th scope="col" className={headCell}>
                            Nama Petugas
                        </th>
                        <th scope="col" className={headCell}>
                            Nomor WA
                        </th>
                        <th scope="col" className={headCell}>
                            Jadwal Petugas
                        </th>
                        <th scope="col" className={headCell}>
                            Status
                        </th>
                        <th scope="col" className={headCell}>
                            Bukti Kehadiran
                        </th>
                        <th scope="col" className={headCell}>
                            Aksi
                        </th>
                    </tr>
                </thead>
                <tbody
                    className={loading ? 'divide-y divide-slate-100 opacity-60' : 'divide-y divide-slate-100'}
                >
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={7} className="px-3 py-10 text-center text-sm text-slate-500">
                                {loading ? 'Memuat jadwal...' : 'Belum ada jadwal pada bulan ini.'}
                            </td>
                        </tr>
                    )}
                    {rows.map((row, index) => (
                        <tr key={row.id} className="hover:bg-slate-50">
                            <td className={cell}>{offset + index + 1}</td>
                            <td className={`${cell} font-medium`}>{row.user.name}</td>
                            <td className={cell}>{formatPhone(row.user.phone)}</td>
                            <td className={cell}>{formatDateLong(row.date)}</td>
                            <td className={cell}>
                                <StatusBadge status={row.status} />
                            </td>
                            <td className={cell}>
                                {row.proof ? (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Camera className="size-4 text-slate-600" aria-hidden="true" />
                                        {formatTimeWit(row.proof.checkedInAt)} WIT
                                    </span>
                                ) : (
                                    <span aria-label="Belum ada bukti">-</span>
                                )}
                            </td>
                            <td className={cell}>
                                <div className="flex items-center gap-1">
                                    <IconButton
                                        label={`Ganti petugas ${row.user.name}`}
                                        onClick={() => onReplace(row)}
                                    >
                                        <Pencil className="size-4" aria-hidden="true" />
                                    </IconButton>
                                    <IconButton
                                        label={`Hapus jadwal ${row.user.name}`}
                                        tone="danger"
                                        onClick={() => onDelete(row)}
                                    >
                                        <Trash2 className="size-4" aria-hidden="true" />
                                    </IconButton>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}