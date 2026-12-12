'use client';

import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Spinner from '@/components/atoms/spinner';
import MonthSwitcher from '@/components/molecules/monthSwitcher';
import { usePetugasCalendar } from '@/hooks/usePetugasCalendar';
import { shiftPeriod } from '@/lib/date';
import AttendanceDetailPanel from './attendanceDetailPanel';
import PetugasCalendar, { calendarLegend } from './petugasCalendar';

interface PetugasDetailPanelProps {
    userId: string;
    initialPeriod: string;
}

// Detail satu petugas: kalender jaga per bulan. Mengetuk tanggal membuka bukti kehadirannya.
export default function PetugasDetailPanel({ userId, initialPeriod }: PetugasDetailPanelProps) {
    const [period, setPeriod] = useState(initialPeriod);
    const [selected, setSelected] = useState<string | null>(null);
    const calendar = usePetugasCalendar(userId, period);

    if (selected) {
        return (
            <div className="space-y-4">
                <Button variant="secondary" onClick={() => setSelected(null)}>
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Kembali ke kalender
                </Button>
                <AttendanceDetailPanel assignmentId={selected} />
            </div>
        );
    }

    const data = calendar.data;
    return (
        <div className="space-y-4">
            <div className="flex justify-center">
                <MonthSwitcher
                    period={period}
                    onPrevious={() => setPeriod(shiftPeriod(period, -1))}
                    onNext={() => setPeriod(shiftPeriod(period, 1))}
                />
            </div>

            {calendar.error && <Alert>{calendar.error}</Alert>}
            {!data && !calendar.error && (
                <p
                    className="flex items-center justify-center gap-2 py-8 text-sm text-slate-600"
                    role="status"
                >
                    <Spinner /> Memuat kalender...
                </p>
            )}

            {data && (
                <>
                    <p className="text-center text-sm text-slate-700">
                        <strong>{data.user.name}</strong> · {data.summary.total} jadwal bulan ini
                    </p>
                    <div className={calendar.loading ? 'opacity-60' : undefined} aria-busy={calendar.loading}>
                        <PetugasCalendar
                            period={period}
                            days={data.days}
                            onSelect={(day) => setSelected(day.assignmentId)}
                        />
                    </div>
                    <ul
                        className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600"
                        aria-label="Keterangan warna"
                    >
                        {calendarLegend.map((item) => (
                            <li key={item.status} className="flex items-center gap-1.5">
                                <span
                                    className={`inline-block size-3 rounded ${item.className.split(' ')[0]}`}
                                    aria-hidden="true"
                                />
                                {item.label}
                            </li>
                        ))}
                    </ul>
                    {data.days.length === 0 && (
                        <p className="text-center text-sm text-slate-500">
                            Tidak ada jadwal jaga pada bulan ini.
                        </p>
                    )}
                </>
            )}
        </div>
    );
}