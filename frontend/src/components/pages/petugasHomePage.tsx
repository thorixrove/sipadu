'use client';

import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Modal from '@/components/molecules/modal';
import PageLoader from '@/components/molecules/pageLoader';
import AttendanceStatusCard from '@/components/organisms/attendanceStatusCard';
import ConfirmationCard from '@/components/organisms/confirmationCard';
import HadirForm from '@/components/organisms/hadirForm';
import HistoryList from '@/components/organisms/historyList';
import IzinForm from '@/components/organisms/izinForm';
import MyScheduleCard from '@/components/organisms/myScheduleCard';
import DashboardLayout from '@/components/templates/dashboardLayout';
import { useLogout } from '@/hooks/useLogout';
import { useMySchedule } from '@/hooks/useMySchedule';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useScheduleActions } from '@/hooks/useScheduleActions';
import { myScheduleService } from '@/lib/myScheduleService';
import type { Coordinates, ReplacementOption } from '@/types/mySchedule';
import { formatDateLong, todayWit } from '@/lib/date';


type ModalType = 'none' | 'hadir' | 'izin';

export default function PetugasHomePage() {
    const { user, error: authError } = useRequireAuth({ role: 'PETUGAS' });
    const logout = useLogout();
    const schedule = useMySchedule();
    const actions = useScheduleActions(schedule.reload);

    const [modal, setModal] = useState<ModalType>('none');
    const [notice, setNotice] = useState<string | null>(null);
    const [options, setOptions] = useState<ReplacementOption[]>([]);

    function openModal(next: ModalType) {
        actions.clearError();
        setNotice(null);
        setModal(next);
        // Daftar rekan yang boleh diusulkan sebagai pengganti dimuat saat form izin dibuka.
        if (next === 'izin' && schedule.data?.current) {
            setOptions([]);
            myScheduleService
                .replacements(schedule.data.current.id)
                .then(setOptions)
                .catch(() => setOptions([]));
        }
    }

    function closeModal() {
        setModal('none');
        actions.clearError();
    }

    async function handleConfirm() {
        const current = schedule.data?.current;
        if (!current) return;
        setNotice(null);
        const done = await actions.run(() => myScheduleService.confirmPresence(current.id));
        if (done) setNotice('Konfirmasi kehadiran tersimpan. Lakukan absen ke Hadiran saat jam jaga.');
    }

    async function handleHadir(photo: Blob, coords: Coordinates) {
        const current = schedule.data?.current;
        if (!current) return;
        const done = await actions.run(() => myScheduleService.submitHadir(current.id, photo, coords));
        if (done) {
            setNotice('Kehadiran Anda berhasil dicatat. Terima kasih!');
            closeModal();
        }
    }

    async function handleIzin(reason: string, replacementId?: string) {
        const current = schedule.data?.current;
        if (!current) return;
        const done = await actions.run(() => myScheduleService.submitIzin(current.id, reason, replacementId));
        if (done) {
            setNotice(
                done.swap
                    ? `Izin Anda berhasil dikirim. Posisi jaga Anda ditukar otomatis: ${done.swap.with} menggantikan Anda, dan Anda dijadwalkan jaga pada ${formatDateLong(done.swap.movedTo)}.`
                    : 'Izin Anda berhasil dikirim. Admin akan menyesuaikan jadwal.',
            );
            closeModal();
        }
    }

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    const data = schedule.data;
    const current = data?.current ?? null;


    return (
        <DashboardLayout title="SIPADU" userName={user.name} roleLabel="Petugas" onLogout={logout}>
            <div className="space-y-4">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Halo, {user.name}!</h1>
                    <p className="text-sm text-slate-600">Pantau jadwal dan kehadiran Anda hari ini.</p>
                    <p className="mt-3 text-sm font-semibold text-slate-900">{formatDateLong(todayWit())}</p>
                </div>

                {notice && <Alert variant="success">{notice}</Alert>}
                {schedule.error && <Alert>{schedule.error}</Alert>}
                {schedule.loading && !data && <PageLoader message="Memuat jadwal..." />}

                {data && !current && (
                    <section className="rounded-2xl bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
                        Belum ada jadwal jaga untuk Anda. Jadwal akan muncul di sini setelah ditetapkan admin.
                    </section>
                )}

                <div className="space-y-4">
                    {current && (
                        <div className="space-y-4">
                            <MyScheduleCard assignment={current} />
                            <div className="grid gap-4 md:grid-cols-2">
                                <ConfirmationCard
                                    assignment={current}
                                    onConfirm={handleConfirm}
                                    busy={actions.busy}
                                    error={modal === 'none' ? actions.error : null}
                                    onHadir={() => openModal('hadir')}
                                    onIzin={() => openModal('izin')}
                                />
                                <AttendanceStatusCard assignment={current} />
                            </div>
                        </div>
                    )}

                    {data && <HistoryList items={data.history} />}
                </div>
            </div>

            <Modal open={modal === 'hadir'} title="Form Keterangan Hadir" onClose={closeModal}>
                <HadirForm onSubmit={handleHadir} loading={actions.busy} error={actions.error} />
            </Modal>

            <Modal open={modal === 'izin'} title="Form Keterangan Izin" onClose={closeModal}>
                <IzinForm
                    onSubmit={handleIzin}
                    options={options}
                    loading={actions.busy}
                    error={actions.error} />
            </Modal>
        </DashboardLayout>
    );
}