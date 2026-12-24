'use client';

import StatusBadge from '@/components/atoms/statusBadge';
import { useAuthedImage } from '@/hooks/useAuthedImage';
import { formatTimeWit } from '@/lib/date';
import type { MyAssignment } from '@/types/mySchedule';

export default function AttendanceStatusCard({ assignment }: { assignment: MyAssignment }) {
    const photo = useAuthedImage(assignment.hasPhoto ? assignment.id : null);

    return (
        <section className="rounded-2xl bg-white p-4 shadow-sm" aria-labelledby="status-title">
            <h2 id="status-title" className="text-lg font-semibold text-slate-900">
                Status Kehadiran Saya
            </h2>
            <div className="mt-2 flex items-center gap-4">
                <dl className="min-w-0 flex-1 divide-y divide-slate-100 text-sm">
                    <div className="flex items-center justify-between gap-3 py-2">
                        <dt className="text-slate-500">Status</dt>
                        <dd>
                            <StatusBadge status={assignment.status} confirmed={assignment.presenceConfirmed} />
                        </dd>
                    </div>
                    {assignment.checkedInAt && (
                        <div className="flex items-center justify-between gap-3 py-2">
                            <dt className="text-slate-500">Jam masuk</dt>
                            <dd className="font-semibold text-slate-900">{formatTimeWit(assignment.checkedInAt)} WIT</dd>
                        </div>
                    )}
                    {assignment.izinReason && (
                        <div className="flex justify-between gap-3 py-2">
                            <dt className="shrink-0 text-slate-500">Keterangan</dt>
                            <dd className="break-words text-right text-slate-900">{assignment.izinReason}</dd>
                        </div>
                    )}
                    {assignment.replacement && (
                        <div className="flex justify-between gap-3 py-2">
                            <dt className="shrink-0 text-slate-500">Usulan pengganti</dt>
                            <dd className="break-words text-right text-slate-900">{assignment.replacement}</dd>
                        </div>
                    )}
                </dl>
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