import { CircleCheck, CircleX } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { AttendanceStatus } from '@/types/schedule';

const meta: Record<AttendanceStatus, { text: string; className: string; failed: boolean }> = {
    HADIR: { text: 'Kehadiran Anda sudah tercatat.', className: 'bg-green-50 text-green-800', failed: false },
    IZIN: { text: 'Izin Anda sudah dikirim.', className: 'bg-blue-50 text-blue-800', failed: false },
    TIDAK_HADIR: { text: 'Anda tercatat tidak hadir.', className: 'bg-red-50 text-red-800', failed: true },
    MENUNGGU: { text: 'Belum ada konfirmasi.', className: 'bg-slate-50 text-slate-700', failed: false },
};

// Pengganti tombol Hadir/Izin setelah petugas selesai mengonfirmasi.
export default function ConfirmedNotice({ status }: { status: AttendanceStatus }) {
    const { text, className, failed } = meta[status];
    const Icon = failed ? CircleX : CircleCheck;

    return (
        <section
            role="status"
            className={cn('flex items-center gap-3 rounded-2xl px-4 py-3 shadow-sm', className)}
        >
            <Icon className="size-6 shrink-0" aria-hidden="true" />
            <p className="text-sm font-semibold">{text}</p>
        </section>
    );
}