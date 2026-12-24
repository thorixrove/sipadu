import { Camera } from 'lucide-react';
import StatusBadge from '@/components/atoms/statusBadge';
import { useAuthedImage } from '@/hooks/useAuthedImage';
import { formatDateLong, formatTimeWit } from '@/lib/date';
import type { MyAssignment } from '@/types/mySchedule';

export default function AttendanceStatusCard({ assignment }: { assignment: MyAssignment }) {
    const photo = useAuthedImage(assignment.hasPhoto ? assignment.id : null);

    return (
        <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm" aria-labelledby="status-title">
            <h2 id="status-title" className="text-center text-lg font-bold text-slate-900">
                Status Kehadiran Saya
            </h2>
            <div className="flex items-center gap-4">
                <div className="flex aspect-4/3 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-sky-50 text-primary/50">
                    {photo.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photo.url} alt="Foto bukti hadir saya" className="size-full object-cover" />
                    ) : (
                        <Camera className="size-8" aria-label="Belum ada foto" />
                    )}
                </div>
                <div className="space-y-1 text-sm text-slate-600">
                    <StatusBadge status={assignment.status} confirmed={assignment.presenceConfirmed} />
                    <p>{formatDateLong(assignment.date)}</p>
                    {assignment.checkedInAt && <p>Masuk {formatTimeWit(assignment.checkedInAt)} WIT</p>}
                </div>
            </div>
            {assignment.izinReason && <p className="break-words text-sm text-slate-600">Keterangan: {assignment.izinReason}</p>}
            {assignment.replacement && <p className="text-sm text-slate-600">Usulan pengganti: {assignment.replacement}</p>}
        </section>
    );
}