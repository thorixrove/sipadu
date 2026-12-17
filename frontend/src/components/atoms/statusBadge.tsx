import type { AttendanceStatus } from '@/types/schedule';
import { cn } from '@/lib/cn';

const meta: Record<AttendanceStatus, { label: string; className: string }> = {
    HADIR: { label: 'Hadir', className: 'bg-green-100 text-green-800' },
    IZIN: { label: 'Izin', className: 'bg-blue-100 text-blue-800' },
    TIDAK_HADIR: { label: 'Tidak Hadir', className: 'bg-red-100 text-red-800' },
    MENUNGGU: { label: 'Belum Konfirmasi', className: 'bg-slate-100 text-slate-700' },
};

export default function StatusBadge({ status }: { status: AttendanceStatus }) {
    const { label, className } = meta[status];
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                className,
            )}
        >
            {label}
        </span>
    );
}