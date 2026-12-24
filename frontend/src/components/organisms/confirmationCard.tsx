import { Info } from 'lucide-react';
import ActionButton from '@/components/atoms/actionButton';
import { formatTimeWit } from '@/lib/date';
import type { MyAssignment } from '@/types/mySchedule';
import ConfirmedNotice from '@/components/organisms/confirmedNotice';

interface ConfirmationCardProps {
    assignment: MyAssignment;
    onHadir: () => void;
    onIzin: () => void;
}

export default function ConfirmationCard({ assignment, onHadir, onIzin }: ConfirmationCardProps) {
    const { actions } = assignment;
    const confirmed = !actions.canHadir && !actions.canIzin && assignment.status !== 'MENUNGGU';

    if (confirmed) return <ConfirmedNotice status={assignment.status} />;

    return (
        <section
            className="space-y-3 rounded-2xl bg-white p-4 shadow-sm"
            aria-labelledby="confirm-title"
        >
            <h2 id="confirm-title" className="text-center text-lg font-semibold text-slate-900">
                Konfirmasi Kehadiran
            </h2>
            <div className="grid grid-cols-2 gap-3">
                <ActionButton tone="success" onClick={onHadir} disabled={!actions.canHadir}>
                    HADIR
                </ActionButton>
                <ActionButton tone="warning" onClick={onIzin} disabled={!actions.canIzin}>
                    IZIN
                </ActionButton>
            </div>
            <p className="flex items-start gap-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-slate-700">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                    Konfirmasi paling lambat pukul {formatTimeWit(actions.deadlineAt)} WIT pada hari jaga.
                    Jika tidak ada konfirmasi apa pun sampai batas itu, status otomatis menjadi{' '}
                    <strong>Tidak Hadir</strong> dan posisi jaga Anda ditukar otomatis dengan petugas lain yang belum berjaga.
                </span>
            </p>
            {assignment.autoPlotted && (
                <p className="text-center text-sm font-medium text-slate-700">
                    Jadwal ini diatur otomatis oleh sistem: menggantikan petugas yang izin atau tidak hadir, atau hasil tukar jadwal Anda.
                </p>
            )}
            {actions.message && <p className="text-center text-sm text-slate-600">{actions.message}</p>}
        </section>
    );
}