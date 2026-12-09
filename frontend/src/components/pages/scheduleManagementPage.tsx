'use client';

import { RotateCcw, UserPlus, WandSparkles, CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import ConfirmDialog from '@/components/molecules/confirmDialog';
import Modal from '@/components/molecules/modal';
import MonthSwitcher from '@/components/molecules/monthSwitcher';
import PageLoader from '@/components/molecules/pageLoader';
import Pagination from '@/components/molecules/pagination';
import SearchBar from '@/components/molecules/searchBar';
import AddPetugasForm from '@/components/organisms/addPetugasForm';
import AssignmentForm, { type AssignmentValues } from '@/components/organisms/assignmentForm';
import GenerateScheduleForm from '@/components/organisms/generateScheduleForm';
import ScheduleTable from '@/components/organisms/scheduleTable';
import AdminLayout from '@/components/templates/adminLayout';
import { useActivePetugas } from '@/hooks/useActivePetugas';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useLogout } from '@/hooks/useLogout';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useScheduleActions } from '@/hooks/useScheduleActions';
import { useSchedules } from '@/hooks/useSchedules';
import { currentPeriod, formatDateLong, periodLabel, periodOf, shiftPeriod } from '@/lib/date';
import { scheduleService } from '@/lib/scheduleService';
import { userService } from '@/lib/userService';
import type { GenerateResult, GenerateScheduleInput, ScheduleRow } from '@/types/schedule';
import type { CreatedPetugas, CreatePetugasInput } from '@/types/user';
import AttendanceDetailPanel from '@/components/organisms/attendanceDetailPanel';

const PAGE_SIZE = 10;

type ModalState =
    | { type: 'none' }
    | { type: 'generate' }
    | { type: 'add' }
    | { type: 'petugas' }
    | { type: 'reset' }
    | { type: 'replace'; row: ScheduleRow }
    | { type: 'delete'; row: ScheduleRow }
    | { type: 'detail'; row: ScheduleRow };

export default function ScheduleManagementPage() {
    const { user, error: authError } = useRequireAuth({ role: 'ADMIN' });
    const logout = useLogout();

    const [period, setPeriod] = useState(currentPeriod);
    const [searchInput, setSearchInput] = useState('');
    const [page, setPage] = useState(1);
    const search = useDebouncedValue(searchInput.trim(), 350);

    const schedules = useSchedules({ period, search, page, limit: PAGE_SIZE });
    const petugas = useActivePetugas();
    const actions = useScheduleActions(schedules.reload);

    const [modal, setModal] = useState<ModalState>({ type: 'none' });
    const [notice, setNotice] = useState<string | null>(null);
    const [generateResult, setGenerateResult] = useState<GenerateResult | null>(null);
    const [createdPetugas, setCreatedPetugas] = useState<CreatedPetugas | null>(null);

    function openModal(next: ModalState) {
        actions.clearError();
        setNotice(null);
        setModal(next);
    }

    function closeModal() {
        setModal({ type: 'none' });
        setGenerateResult(null);
        setCreatedPetugas(null);
        actions.clearError();
    }

    function changePeriod(next: string) {
        setPeriod(next);
        setPage(1);
    }

    async function handleGenerate(values: GenerateScheduleInput) {
        const result = await actions.run(() => scheduleService.generate(values));
        if (result) {
            setGenerateResult(result);
            changePeriod(result.period);
        }
    }

    async function handleAdd(values: AssignmentValues) {
        const added = await actions.run(() => scheduleService.add(values));
        if (added) {
            changePeriod(periodOf(added.date));
            setNotice(`Jadwal ${added.user.name} pada ${formatDateLong(added.date)} ditambahkan.`);
            closeModal();
        }
    }

    async function handleReplace(row: ScheduleRow, values: AssignmentValues) {
        const updated = await actions.run(() =>
            scheduleService.replace(row.id, { userId: values.userId, force: values.force }),
        );
        if (updated) {
            setNotice(`${row.user.name} diganti dengan ${updated.user.name}.`);
            closeModal();
        }
    }

    async function handleDelete(row: ScheduleRow) {
        const done = await actions.run(() => scheduleService.remove(row.id));
        if (done) {
            // Bila baris terakhir di halaman ini dihapus, mundur satu halaman.
            if (schedules.data?.items.length === 1 && page > 1) setPage(page - 1);
            setNotice(`Jadwal ${row.user.name} dihapus.`);
            closeModal();
        }
    }

    async function handleReset() {
        const result = await actions.run(() => scheduleService.reset(period));
        if (result) {
            setPage(1);
            setNotice(`Jadwal ${periodLabel(period)} dikosongkan: ${result.message}`);
            closeModal();
        }
    }

    async function handleCreatePetugas(input: CreatePetugasInput) {
        const created = await actions.run(() => userService.create(input));
        if (created) {
            setCreatedPetugas(created);
            petugas.reload();
        }
    }

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    const data = schedules.data;
    const rows = data?.items ?? [];
    const currentRow = modal.type === 'replace' || modal.type === 'delete' ? modal.row : null;

    return (
        <AdminLayout userName={user.name} onLogout={logout}>
            <div className="mx-auto max-w-6xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold text-primary">Manajemen Jadwal</h1>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="accent" onClick={() => openModal({ type: 'petugas' })}>
                            <UserPlus className="size-4" aria-hidden="true" />
                            Tambah Petugas
                        </Button>
                        <Button onClick={() => openModal({ type: 'generate' })}>
                            <WandSparkles className="size-4" aria-hidden="true" />
                            Generate Jadwal
                        </Button>
                        <Button variant="secondary" onClick={() => openModal({ type: 'add' })}>
                            <CalendarPlus className="size-4" aria-hidden="true" />
                            Tambah Jadwal
                        </Button>
                    </div>
                </div>

                {notice && <Alert variant="success">{notice}</Alert>}
                {schedules.error && <Alert>{schedules.error}</Alert>}

                <section
                    className="space-y-4 rounded-xl bg-white p-4 shadow-sm sm:p-5"
                    aria-labelledby="list-title"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 id="list-title" className="text-lg font-semibold text-slate-900">
                            Daftar Jadwal Petugas
                        </h2>
                        <SearchBar
                            value={searchInput}
                            onChange={(v) => {
                                setSearchInput(v);
                                setPage(1);
                            }}
                            placeholder="Cari nama petugas"
                        />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <MonthSwitcher
                            period={period}
                            onPrevious={() => changePeriod(shiftPeriod(period, -1))}
                            onNext={() => changePeriod(shiftPeriod(period, 1))}
                        />
                        <Button variant="secondary" onClick={() => openModal({ type: 'reset' })}>
                            <RotateCcw className="size-4" aria-hidden="true" />
                            Kosongkan Jadwal
                        </Button>
                    </div>

                    <ScheduleTable
                        rows={rows}
                        offset={(page - 1) * PAGE_SIZE}
                        loading={schedules.loading}
                        onReplace={(row) => openModal({ type: 'replace', row })}
                        onDelete={(row) => openModal({ type: 'delete', row })}
                        onViewDetail={(row) => openModal({ type: 'detail', row })}
                    />
                    {data && <Pagination meta={data.meta} onChange={setPage} />}
                </section>
            </div>

            <Modal open={modal.type === 'generate'} title="Generate Jadwal" onClose={closeModal}>
                <GenerateScheduleForm
                    defaultPeriod={period < currentPeriod() ? currentPeriod() : period}
                    activePetugasCount={petugas.petugas.length}
                    onSubmit={handleGenerate}
                    loading={actions.busy}
                    error={actions.error}
                    result={generateResult}
                    onClose={closeModal}
                />
            </Modal>

            <Modal open={modal.type === 'add'} title="Tambah Jadwal" onClose={closeModal}>
                <AssignmentForm
                    mode="add"
                    petugas={petugas.petugas}
                    loading={actions.busy}
                    error={actions.error ?? petugas.error}
                    onSubmit={handleAdd}
                />
            </Modal>

            <Modal open={modal.type === 'replace'} title="Ganti Petugas" onClose={closeModal}>
                {modal.type === 'replace' && (
                    <AssignmentForm
                        mode="replace"
                        petugas={petugas.petugas}
                        date={modal.row.date}
                        currentUser={modal.row.user}
                        loading={actions.busy}
                        error={actions.error ?? petugas.error}
                        onSubmit={(values) => handleReplace(modal.row, values)}
                    />
                )}
            </Modal>

            <Modal open={modal.type === 'petugas'} title="Tambah Petugas" onClose={closeModal}>
                <AddPetugasForm
                    onSubmit={handleCreatePetugas}
                    loading={actions.busy}
                    error={actions.error}
                    created={createdPetugas}
                    onClose={closeModal}
                />
            </Modal>

            <Modal open={modal.type === 'detail'} title="Detail Kehadiran" onClose={closeModal}>
                {modal.type === 'detail' && <AttendanceDetailPanel assignmentId={modal.row.id} />}
            </Modal>

            <ConfirmDialog
                open={modal.type === 'delete'}
                title="Hapus Jadwal"
                message={
                    currentRow
                        ? `Hapus jadwal ${currentRow.user.name} pada ${formatDateLong(currentRow.date)}?`
                        : ''
                }
                confirmLabel="Hapus"
                loading={actions.busy}
                error={actions.error}
                onConfirm={() => currentRow && handleDelete(currentRow)}
                onClose={closeModal}
            />

            <ConfirmDialog
                open={modal.type === 'reset'}
                title="Kosongkan Jadwal"
                message={`Hapus semua jadwal ${periodLabel(period)} mulai hari ini yang belum dikonfirmasi dan belum ada bukti kehadiran? Jadwal yang sudah berjalan tidak ikut terhapus.`}
                confirmLabel="Kosongkan"
                loading={actions.busy}
                error={actions.error}
                onConfirm={handleReset}
                onClose={closeModal}
            />
        </AdminLayout>
    );
}