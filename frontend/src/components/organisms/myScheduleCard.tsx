import { CalendarDays, Clock, Users } from 'lucide-react';
import InfoTile from '@/components/molecules/infoTile';
import { formatDateLong } from '@/lib/date';
import { relativeDayLabel } from '@/lib/dayLabel';
import type { MyAssignment } from '@/types/mySchedule';

export default function MyScheduleCard({ assignment }: { assignment: MyAssignment }) {
    const label = relativeDayLabel(assignment.date);
    const isRelative = label === 'HARI INI' || label === 'BESOK';
    const time = `${assignment.startTime.replace(':', '.')} - ${assignment.endTime.replace(':', '.')}`;
    const partners =
        assignment.partners.length > 0 ? assignment.partners.join(', ') : 'Berjaga sendiri';

    return (
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm" aria-labelledby="schedule-title">
            <div className="bg-navy px-4 py-3 text-white">
                <h2 id="schedule-title" className="text-xs font-semibold tracking-widest text-white/80">
                    {isRelative ? `JADWAL JAGA ANDA ${label}` : 'JADWAL JAGA ANDA'}
                </h2>
                <p className="mt-1 flex items-center gap-2 text-lg font-bold">
                    <CalendarDays className="size-5 shrink-0" aria-hidden="true" />
                    {formatDateLong(assignment.date)}
                </p>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2">
                <InfoTile icon={Clock} label="Jam jaga" value={time} />
                <InfoTile icon={Users} label="Bersama" value={partners} />
            </div>
        </section>
    );
}