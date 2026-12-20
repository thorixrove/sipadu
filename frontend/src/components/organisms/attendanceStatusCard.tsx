'use client';

import StatusBadge from '@/components/atoms/statusBadge';
import { useAuthedImage } from '@/hooks/useAuthedImage';
import { formatDateLong, formatTimeWit } from '@/lib/date';
import type { MyAssignment } from '@/types/mySchedule';

export default function AttendanceStatusCard({ assignment }: { assignment: MyAssignment }) {
    const photo = useAuthedImage(assignment.hasPhoto ? assignment.id : null);

    return (
        <section className="rounded-2xl bg-white p-4 shadow-sm" aria-labelledby="status-title">
            <h2 id="status-title" className="text-lg font-semibold text-slate-900">
                Status Kehadiran Saya
            </h2>
            <div className="mt-3 flex items-center gap-4">
                <div className="min-w-0 flex-1 space-y-1 text-sm text-slate-700">
                    <StatusBadge status={assignment.status} />
                    <p>{formatDateLong(assignment.date)}</p>
                    {assignment.checkedInAt && <p>Jam masuk: {formatTimeWit(assignment.checkedInAt)} WIT</p>}
                    {assignment.izinReason && (
                        <p className="break-words">Keterangan: {assignment.izinReason}</p>
                    )}
                    {assignment.replacement && (
                        <p className="break-words">Usulan pengganti: {assignment.replacement}</p>
                    )}
                </div>
                {assignment.hasPhoto && (
                    <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {photo.url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={photo.url} alt="Foto bukti hadir saya" className="size-full object-cover" />
                        ) : (
                            <p className="flex size-full items-center justify-center p-1 text-center text-[10px] text-slate-500">
                                {photo.error ? 'Foto gagal dimuat' : 'Memuat foto...'}
                            </p>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}