import { CircleCheck, FilePenLine, Info } from 'lucide-react';
import ActionButton from '@/components/atoms/actionButton';
import Alert from '@/components/atoms/alert';
import ConfirmedNotice from '@/components/organisms/confirmedNotice';
import { formatTimeWit } from '@/lib/date';
import type { MyAssignment } from '@/types/mySchedule';

interface ConfirmationCardProps {
    assignment: MyAssignment;
    busy: boolean;
    error: string | null;
    onConfirm: () => void;
    onHadir: () => void;
    onIzin: () => void;
}

export default function ConfirmationCard(props: ConfirmationCardProps) {
    const { assignment, busy, error, onConfirm, onHadir, onIzin } = props;
    const { actions, presenceConfirmed, status, autoPlotted } = assignment;

    if (status !== 'MENUNGGU') return <ConfirmedNotice status={status} />;

    // canIzin dari server = masih menunggu dan belum lewat batas.
    const open = actions.canIzin;
    const deadline = formatTimeWit(actions.deadlineAt);
    const hint = !open
        ? 'Batas konfirmasi sudah lewat.'
        : presenceConfirmed
            ? `Isi absen pada hari jaga pukul ${formatTimeWit(actions.opensAt)} - ${deadline} WIT.`
            : `Konfirmasi atau ajukan izin sebelum pukul ${formatTimeWit(actions.confirmBy)} WIT pada hari jaga.`;

    return (
        <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm" aria-labelledby="confirm-title">
            <h2 id="confirm-title" className="text-center text-lg font-bold text-slate-900">
                Konfirmasi Kehadiran
            </h2>
            <div className="grid grid-cols-2 gap-3">
                <ActionButton
                    tone="primary"
                    onClick={presenceConfirmed ? onHadir : onConfirm}
                    disabled={presenceConfirmed ? !actions.canHadir : !open || busy}
                >
                    <CircleCheck className="size-6" aria-hidden="true" />
                    {presenceConfirmed ? 'Hadir' : busy ? 'Menyimpan...' : 'Konfirmasi Hadir'}
                </ActionButton>
                <ActionButton tone="secondary" onClick={onIzin} disabled={presenceConfirmed || !open}>
                    <FilePenLine className="size-6" aria-hidden="true" />
                    Izin
                </ActionButton>
            </div>
            <p className="flex items-start gap-2 text-sm text-slate-600">
                <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                    {hint}
                    {open && (
                        <span className="block">
                            {presenceConfirmed ? 'Jika belum absen' : 'Jika belum konfirmasi'} sampai batas itu, status menjadi{' '}
                            <strong className="text-danger">Tidak Hadir</strong>.
                        </span>
                    )}
                </span>
            </p>
            {autoPlotted && <p className="text-xs text-slate-500">Jadwal ini diatur otomatis oleh sistem.</p>}
            {error && <Alert>{error}</Alert>}
        </section>
    );
}