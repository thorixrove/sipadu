'use client';

import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Checkbox from '@/components/atoms/checkbox';
import FormField from '@/components/molecules/formField';
import { cn } from '@/lib/cn';
import {
    currentPeriod,
    datesInPeriod,
    dayOfMonth,
    formatDateLong,
    formatDateShort,
    isWeekend,
    listWorkDates,
    todayWit,
    weekdayIndexMondayFirst,
} from '@/lib/date';
import type { GenerateResult, GenerateScheduleInput } from '@/types/schedule';

interface GenerateScheduleFormProps {
    defaultPeriod: string;
    activePetugasCount: number;
    // Aturan kategori: jumlah petugas per hari dan ringkasannya (contoh "2 petugas per hari, pukul 08.00-16.00 WIT").
    shiftSize: number;
    ruleLabel: string;
    onSubmit: (values: GenerateScheduleInput) => void | Promise<void>;
    loading: boolean;
    error: string | null;
    result: GenerateResult | null;
    onClose: () => void;
}

const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function Summary({ result, onClose }: { result: GenerateResult; onClose: () => void }) {
    return (
        <div className="space-y-4">
            <Alert variant="success">{result.message}</Alert>
            {result.unfilledDates.length > 0 && (
                <div className="text-sm text-slate-700">
                    <p className="font-medium">Tanggal yang belum terisi:</p>
                    <p className="mt-1">{result.unfilledDates.map(formatDateShort).join(', ')}</p>
                    <p className="mt-2 text-slate-600">
                        Tambahkan petugas lewat tombol Daftar Petugas, lalu jalankan Generate Jadwal lagi.
                        Tanggal yang sudah terisi tidak akan berubah.
                    </p>
                </div>
            )}
            <div className="flex justify-end">
                <Button onClick={onClose}>Selesai</Button>
            </div>
        </div>
    );
}

function Fields({
    defaultPeriod,
    activePetugasCount,
    shiftSize,
    ruleLabel,
    onSubmit,
    loading,
    error,
}: Omit<GenerateScheduleFormProps, 'result' | 'onClose'>) {
    const [period, setPeriod] = useState(defaultPeriod);
    const [excluded, setExcluded] = useState<Set<string>>(new Set());
    const [includeWeekends, setIncludeWeekends] = useState(false);

    const today = todayWit();
    const dates = /^\d{4}-\d{2}$/.test(period) ? datesInPeriod(period) : [];
    const workDays = dates.length > 0 ? listWorkDates(period, excluded, includeWeekends).length : 0;
    const needed = workDays * shiftSize;
    const shortage = Math.max(0, needed - activePetugasCount);

    function changePeriod(value: string) {
        setPeriod(value);
        setExcluded(new Set());
    }

    function toggle(date: string) {
        setExcluded((current) => {
            const next = new Set(current);
            if (next.has(date)) next.delete(date);
            else next.add(date);
            return next;
        });
    }

    return (
        <form
            noValidate
            className="space-y-4"
            onSubmit={(event) => {
                event.preventDefault();
                if (dates.length === 0) return;
                void onSubmit({ period, excludeDates: [...excluded], includeWeekends });
            }}
        >
            {error && <Alert>{error}</Alert>}
            <FormField
                id="generate-period"
                label="Bulan"
                type="month"
                min={currentPeriod()}
                value={period}
                onChange={(event) => changePeriod(event.target.value)}
                disabled={loading}
            />

            <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-slate-700">
                    Tandai tanggal libur (opsional)
                </legend>
                <p className="text-xs text-slate-500">
                    Ketuk tanggal untuk menandai libur nasional atau cuti bersama. Tanggal yang sudah lewat
                    tidak bisa dipilih.
                </p>
                {dates.length > 0 && (
                    <div className="grid grid-cols-7 gap-1" role="group" aria-label="Kalender bulan">
                        {WEEKDAY_LABELS.map((label) => (
                            <span key={label} className="py-1 text-center text-[11px] font-medium text-slate-500">
                                {label}
                            </span>
                        ))}
                        {Array.from({ length: weekdayIndexMondayFirst(dates[0]) }, (_, i) => (
                            <span key={`blank-${i}`} aria-hidden="true" />
                        ))}
                        {dates.map((date) => {
                            const disabled = date < today || (isWeekend(date) && !includeWeekends);
                            const off = excluded.has(date);
                            return (
                                <button
                                    key={date}
                                    type="button"
                                    disabled={disabled || loading}
                                    aria-pressed={off}
                                    title={formatDateLong(date)}
                                    onClick={() => toggle(date)}
                                    className={cn(
                                        'rounded-md py-1.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                                        disabled && 'cursor-not-allowed bg-slate-100 text-slate-300',
                                        !disabled && !off && 'bg-primary/10 text-primary hover:bg-primary/20',
                                        !disabled && off && 'bg-danger text-white',
                                    )}
                                >
                                    {dayOfMonth(date)}
                                </button>
                            );
                        })}
                    </div>
                )}
            </fieldset>

            <label className="flex items-center gap-2 text-sm text-slate-700">
                <Checkbox
                    checked={includeWeekends}
                    onChange={(event) => setIncludeWeekends(event.target.checked)}
                    disabled={loading}
                />
                Sertakan Sabtu dan Minggu
            </label>

            <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
                Aturan kategori: {ruleLabel}. Perkiraan: {workDays} hari jaga, butuh {needed} petugas,
                tersedia {activePetugasCount} petugas aktif.
                {shortage > 0 && (
                    <span className="font-medium text-danger">
                        {' '}
                        Kurang {shortage} petugas, sebagian hari tidak akan terisi.
                    </span>
                )}
            </p>

            <div className="flex justify-end">
                <Button type="submit" loading={loading} disabled={workDays === 0}>
                    Buat Jadwal
                </Button>
            </div>
        </form>
    );
}

export default function GenerateScheduleForm({
    result,
    onClose,
    ...fieldProps
}: GenerateScheduleFormProps) {
    return result ? <Summary result={result} onClose={onClose} /> : <Fields {...fieldProps} />;
}