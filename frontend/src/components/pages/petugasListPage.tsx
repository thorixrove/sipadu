'use client';

import { Download, FileUp, ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Select from '@/components/atoms/select';
import ConfirmDialog from '@/components/molecules/confirmDialog';
import Modal from '@/components/molecules/modal';
import PageLoader from '@/components/molecules/pageLoader';
import Pagination from '@/components/molecules/pagination';
import SearchBar from '@/components/molecules/searchBar';
import CategoryManager from '@/components/organisms/categoryManager';
import CredentialsPanel from '@/components/organisms/credentialsPanel';
import ImportPetugasPanel from '@/components/organisms/importPetugasPanel';
import PetugasForm, { type PetugasFormValues } from '@/components/organisms/petugasForm';
import PetugasTable from '@/components/organisms/petugasTable';
import AdminLayout from '@/components/templates/adminLayout';
import { useCategories } from '@/hooks/useCategories';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useLogout } from '@/hooks/useLogout';
import { usePetugasList } from '@/hooks/usePetugasList';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useScheduleActions } from '@/hooks/useScheduleActions';
import { categoryService } from '@/lib/categoryService';
import { downloadBlob } from '@/lib/download';
import { userService } from '@/lib/userService';
import { useRouter } from 'next/navigation';
import type { Category, CategoryInput } from '@/types/category';
import type { ImportResult, PetugasCredentials } from '@/types/petugas';
import type { PublicUser } from '@/types/user';

const PAGE_SIZE = 10;

type ModalState =
    | { type: 'none' }
    | { type: 'add' }
    | { type: 'edit'; user: PublicUser }
    | { type: 'reset'; user: PublicUser }
    | { type: 'delete'; user: PublicUser }
    | { type: 'credentials' }
    | { type: 'import' }
    | { type: 'categories' };

export default function PetugasListPage() {
    const { user, error: authError } = useRequireAuth({ role: 'ADMIN' });
    const logout = useLogout();
    const router = useRouter();

    const [searchInput, setSearchInput] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [page, setPage] = useState(1);
    const search = useDebouncedValue(searchInput.trim(), 350);

    const list = usePetugasList({ search, categoryId }, page, PAGE_SIZE);
    const categories = useCategories();
    const actions = useScheduleActions(() => {
        list.reload();
        categories.reload();
    });

    const [modal, setModal] = useState<ModalState>({ type: 'none' });
    const [notice, setNotice] = useState<string | null>(null);
    const [credentials, setCredentials] = useState<{
        message: string;
        data: PetugasCredentials;
    } | null>(null);
    const [importResult, setImportResult] = useState<ImportResult | null>(null);

    function openModal(next: ModalState) {
        actions.clearError();
        setNotice(null);
        setModal(next);
    }

    function closeModal() {
        setModal({ type: 'none' });
        setCredentials(null);
        setImportResult(null);
        actions.clearError();
    }

    function changeFilter(next: { search?: string; categoryId?: string }) {
        if (next.search !== undefined) setSearchInput(next.search);
        if (next.categoryId !== undefined) setCategoryId(next.categoryId);
        setPage(1);
    }

    async function handleCreate(values: PetugasFormValues) {
        const created = await actions.run(() =>
            userService.create({
                name: values.name,
                phone: values.phone,
                email: values.email,
                categoryId: values.categoryId,
            }),
        );
        if (created) {
            setCredentials({
                message: `${created.user.name} berhasil ditambahkan.`,
                data: created,
            });
            setModal({ type: 'credentials' });
        }
    }

    async function handleEdit(target: PublicUser, values: PetugasFormValues) {
        const updated = await actions.run(() => userService.update(target.id, values));
        if (updated) {
            setNotice(`Data ${updated.name} diperbarui.`);
            closeModal();
        }
    }

    async function handleReset(target: PublicUser) {
        const result = await actions.run(() => userService.resetPassword(target.id));
        if (result) {
            setCredentials({
                message: `Password ${target.name} berhasil di-reset.`,
                data: { user: target, ...result },
            });
            setModal({ type: 'credentials' });
        }
    }

    async function handleDelete(target: PublicUser) {
        const done = await actions.run(() => userService.remove(target.id));
        if (done) {
            // Bila baris terakhir di halaman ini dihapus, mundur satu halaman.
            if (list.data?.items.length === 1 && page > 1) setPage(page - 1);
            setNotice(`${target.name} dihapus.`);
            closeModal();
        }
    }

    async function handleImport(file: File, targetCategoryId: string) {
        const result = await actions.run(() => userService.importExcel(file, targetCategoryId));
        if (result) setImportResult(result);
    }

    async function handleDownload(task: () => Promise<Blob>, filename: string) {
        const blob = await actions.run(task);
        if (blob) downloadBlob(blob, filename);
    }

    // id kosong = kategori baru; selain itu mengubah nama dan aturan jadwal kategori tersebut.
    async function handleSaveCategory(id: string | null, input: CategoryInput): Promise<boolean> {
        const saved = await actions.run(() =>
            id ? categoryService.update(id, input) : categoryService.create(input),
        );
        return saved !== null;
    }

    async function handleDeleteCategory(category: Category) {
        const agreed = window.confirm(
            `Hapus kategori ${category.name}? ${category.petugasCount} petugas menjadi tanpa kategori dan jadwal mendatangnya ikut terhapus.`,
        );
        if (!agreed) return;
        const done = await actions.run(() => categoryService.remove(category.id));
        if (done && categoryId === category.id) changeFilter({ categoryId: '' });
    }

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    const data = list.data;
    const target = modal.type === 'reset' || modal.type === 'delete' ? modal.user : null;

    return (
        <AdminLayout userName={user.name} onLogout={logout}>
            <div className="mx-auto max-w-6xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <button
                            type="button"
                            onClick={() => router.push('/admin/jadwal')}
                            className="mb-1 flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-primary"
                        >
                            <ArrowLeft className="size-4" aria-hidden="true" />
                            Kembali ke Jadwal
                        </button>
                        <h1 className="text-2xl font-bold text-primary">Daftar Petugas</h1>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" onClick={() => openModal({ type: 'categories' })}>
                            Kelola Kategori
                        </Button>
                        <Button onClick={() => openModal({ type: 'add' })}>Tambah Petugas</Button>
                    </div>
                </div>

                {notice && <Alert variant="success">{notice}</Alert>}
                {list.error && <Alert>{list.error}</Alert>}
                {categories.error && <Alert>{categories.error}</Alert>}
                {modal.type === 'none' && actions.error && <Alert>{actions.error}</Alert>}

                <section
                    className="space-y-4 rounded-xl bg-white p-4 shadow-sm sm:p-5"
                    aria-label="Daftar petugas"
                >
                    <div className="flex flex-wrap items-center gap-2">
                        <Button onClick={() => openModal({ type: 'import' })}>
                            <FileUp className="size-4" aria-hidden="true" />
                            Import Excel
                        </Button>
                        <Button
                            variant="secondary"
                            loading={actions.busy}
                            onClick={() =>
                                handleDownload(
                                    () => userService.exportExcel({ search, categoryId }),
                                    'daftar-petugas.xlsx',
                                )
                            }
                        >
                            <Download className="size-4" aria-hidden="true" />
                            Export
                        </Button>
                        <div className="ml-auto flex flex-wrap items-center gap-2">
                            <Select
                                aria-label="Filter kategori"
                                className="w-auto"
                                value={categoryId}
                                onChange={(event) => changeFilter({ categoryId: event.target.value })}
                            >
                                <option value="">Semua kategori</option>
                                {categories.categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </Select>
                            <SearchBar
                                value={searchInput}
                                onChange={(value) => changeFilter({ search: value })}
                                placeholder="Cari nama, email, atau nomor HP"
                            />
                        </div>
                    </div>

                    <PetugasTable
                        items={data?.items ?? []}
                        offset={(page - 1) * PAGE_SIZE}
                        loading={list.loading}
                        onEdit={(row) => openModal({ type: 'edit', user: row })}
                        onResetPassword={(row) => openModal({ type: 'reset', user: row })}
                        onDelete={(row) => openModal({ type: 'delete', user: row })}
                    />
                    {data && <Pagination meta={data.meta} onChange={setPage} />}
                </section>
            </div>

            <Modal open={modal.type === 'add'} title="Tambah Petugas" onClose={closeModal}>
                <PetugasForm
                    categories={categories.categories}
                    onSubmit={handleCreate}
                    loading={actions.busy}
                    error={actions.error}
                />
            </Modal>

            <Modal open={modal.type === 'edit'} title="Edit Petugas" onClose={closeModal}>
                {modal.type === 'edit' && (
                    <PetugasForm
                        user={modal.user}
                        categories={categories.categories}
                        onSubmit={(values) => handleEdit(modal.user, values)}
                        loading={actions.busy}
                        error={actions.error}
                    />
                )}
            </Modal>

            <Modal open={modal.type === 'credentials'} title="Password Awal" onClose={closeModal}>
                {credentials && (
                    <CredentialsPanel
                        message={credentials.message}
                        credentials={credentials.data}
                        onClose={closeModal}
                    />
                )}
            </Modal>

            <Modal open={modal.type === 'import'} title="Import Excel" onClose={closeModal}>
                <ImportPetugasPanel
                    categories={categories.categories}
                    onSubmit={handleImport}
                    onDownloadTemplate={() =>
                        handleDownload(() => userService.importTemplate(), 'template-petugas.xlsx')
                    }
                    onClose={closeModal}
                    loading={actions.busy}
                    error={actions.error}
                    result={importResult}
                />
            </Modal>

            <Modal open={modal.type === 'categories'} title="Kelola Kategori" onClose={closeModal}>
                <CategoryManager
                    categories={categories.categories}
                    onSave={handleSaveCategory}
                    onDelete={handleDeleteCategory}
                    busy={actions.busy}
                    error={actions.error}
                />
            </Modal>

            <ConfirmDialog
                open={modal.type === 'reset'}
                title="Reset Password"
                message={
                    target
                        ? `Buat password baru untuk ${target.name}? Password lama tidak berlaku lagi dan password baru dikirim ke WhatsApp petugas.`
                        : ''
                }
                confirmLabel="Reset"
                loading={actions.busy}
                error={actions.error}
                onConfirm={() => target && handleReset(target)}
                onClose={closeModal}
            />

            <ConfirmDialog
                open={modal.type === 'delete'}
                title="Hapus Petugas"
                message={
                    target
                        ? `Hapus ${target.name}? Petugas yang sudah punya riwayat jadwal tidak bisa dihapus; nonaktifkan lewat menu Edit.`
                        : ''
                }
                confirmLabel="Hapus"
                loading={actions.busy}
                error={actions.error}
                onConfirm={() => target && handleDelete(target)}
                onClose={closeModal}
            />
        </AdminLayout>
    );
}