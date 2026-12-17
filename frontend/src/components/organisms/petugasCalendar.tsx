import { cn } from '@/lib/cn';
import { dayOfMonth, datesInPeriod, formatDateLong, weekdayIndexMondayFirst } from '@/lib/date';
import type { AttendanceStatus } from '@/types/schedule';
import type { CalendarDay } from '@/types/report';

interface PetugasCalendarProps {
    period: string;
    days: CalendarDay[];
    onSelect: (day: CalendarDay) => void;
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const statusStyle: Record<AttendanceStatus, { label: string; className: string }> = {
    HADIR: { label: 'Hadir', className: 'bg-success text-white hover:bg-green-600' },
    IZIN: { label: 'Izin', className: 'bg-warning text-slate-900 hover:bg-amber-400' },
    TIDAK_HADIR: { label: 'Tidak Hadir', className: 'bg-danger text-white hover:bg-red-700' },
    MENUNGGU: { label: 'Belum Konfirmasi', className: 'bg-slate-300 text-slate-800 hover:bg-slate-400' },
};

export const calendarLegend = (Object.keys(statusStyle) as AttendanceStatus[]).map((status) => ({
    status,
    ...statusStyle[status],
}));

export default function PetugasCalendar({ period, days, onSelect }: PetugasCalendarProps) {
    const dates = datesInPeriod(period);
    const byDate = new Map(days.map((day) => [day.date, day]));

    return (
        <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Kalender jadwal jaga">
            {WEEKDAYS.map((label) => (
                <span key={label} className="py-1 text-center text-[11px] font-medium text-slate-500">
                    {label}
                </span>
            ))}
            {Array.from({ length: weekdayIndexMondayFirst(dates[0]) }, (_, i) => (
                <span key={`blank-${i}`} aria-hidden="true" />
            ))}
            {dates.map((date) => {
                const duty = byDate.get(date);
                if (!duty) {
                    return (
                        <span
                            key={date}
                            className="flex aspect-square items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400"
                        >
                            {dayOfMonth(date)}
                        </span>
                    );
                }
                const style = statusStyle[duty.status];
                return (
                    <button
                        key={date}
                        type="button"
                        onClick={() => onSelect(duty)}
                        aria-label={`${formatDateLong(date)}: ${style.label}`}
                        className={cn(
                            'flex aspect-square items-center justify-center rounded-lg text-sm font-bold transition',
                            'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1',
                            style.className,
                        )}
                    >
                        {dayOfMonth(date)}
                    </button>
                );
            })}
        </div>
    );
}