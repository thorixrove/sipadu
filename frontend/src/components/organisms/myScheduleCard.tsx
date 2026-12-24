import { Clock, Users } from 'lucide-react';
import { formatDateLong } from '@/lib/date';
import { relativeDayLabel } from '@/lib/dayLabel';
import type { MyAssignment } from '@/types/mySchedule';

export default function MyScheduleCard({ assignment }: { assignment: MyAssignment }) {
    const label = relativeDayLabel(assignment.date);
    const relative = label === 'HARI INI' ? 'Hari Ini' : label === 'BESOK' ? 'Besok' : null;
    const time = `${assignment.startTime.replace(':', '.')} - ${assignment.endTime.replace(':', '.')}`;
    const partners = assignment.partners.join(', ') || 'Berjaga sendiri';
    const chip = 'flex items-center gap-3 rounded-2xl bg-white px-5 py-3 text-slate-900';

    return (
        <section
            className="rounded-3xl bg-linear-to-br from-primary to-navy p-5 text-center text-white shadow-xl shadow-primary/20 sm:p-7"
            aria-labelledby="schedule-title"
        >
            <h2 id="schedule-title" className="text-xl font-bold sm:text-2xl">
                Jadwal Jaga Anda {relative}
            </h2>
            <p className="mt-1 text-sm text-white/80">{formatDateLong(assignment.date)}</p>
            <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
                <div className={chip}>
                    <Users className="size-6 shrink-0 text-primary" aria-hidden="true" />
                    <p className="text-left text-xs text-slate-500">
                        Jaga bersama
                        <span className="block text-sm font-bold text-slate-900">{partners}</span>
                    </p>
                </div>
                <div className={chip}>
                    <Clock className="size-6 shrink-0 text-primary" aria-hidden="true" />
                    <p className="text-sm font-bold">{time}</p>
                </div>
            </div>
        </section>
    );
}