import { Clock } from 'lucide-react';
import { formatDateLong } from '@/lib/date';
import { relativeDayLabel } from '@/lib/dayLabel';
import type { MyAssignment } from '@/types/mySchedule';

export default function MyScheduleCard({ assignment }: { assignment: MyAssignment }) {
    const label = relativeDayLabel(assignment.date);
    const isRelative = label === 'HARI INI' || label === 'BESOK';

    return (
        <section className="rounded-2xl bg-sky-100 p-4 text-center" aria-labelledby="schedule-title">
            <h2
                id="schedule-title"
                className="text-sm font-bold tracking-wide text-slate-900 sm:text-base"
            >
                JADWAL JAGA ANDA {isRelative ? label : ''}
            </h2>
            <p className="mt-0.5 text-sm text-slate-700">{formatDateLong(assignment.date)}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold">
                    <Clock className="size-4" aria-hidden="true" />
                    {assignment.startTime.replace(':', '.')} - {assignment.endTime.replace(':', '.')}
                </span>
                <span className="rounded-full bg-white px-3 py-1.5">
                    {assignment.partners.length > 0 ? (
                        <>
                            Bersama: <strong>{assignment.partners.join(', ')}</strong>
                        </>
                    ) : (
                        'Anda berjaga sendiri'
                    )}
                </span>
            </div>
        </section>
    );
}