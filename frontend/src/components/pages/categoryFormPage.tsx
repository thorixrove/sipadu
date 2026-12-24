'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Alert from '@/components/atoms/alert';
import PageLoader from '@/components/molecules/pageLoader';
import CategoryForm from '@/components/organisms/categoryForm';
import AdminLayout from '@/components/templates/adminLayout';
import { useCategories } from '@/hooks/useCategories';
import { useLogout } from '@/hooks/useLogout';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { useScheduleActions } from '@/hooks/useScheduleActions';
import { categoryService } from '@/lib/categoryService';
import type { CategoryInput } from '@/types/category';

const BACK_URL = '/admin/petugas';

// id kosong = halaman tambah; selain itu halaman ubah kategori.
export default function CategoryFormPage({ id }: { id?: string }) {
    const router = useRouter();
    const logout = useLogout();
    const { user, error: authError } = useRequireAuth({ role: 'ADMIN' });
    const { categories, loaded, error: loadError } = useCategories();
    const actions = useScheduleActions(() => { });

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    const category = categories.find((item) => item.id === id);

    async function handleSubmit(input: CategoryInput): Promise<boolean> {
        const saved = await actions.run(() =>
            id ? categoryService.update(id, input) : categoryService.create(input),
        );
        if (saved !== null) router.push(BACK_URL);
        return saved !== null;
    }

    function renderForm() {
        if (id && !loaded) return <PageLoader />;
        if (loadError) return <Alert>{loadError}</Alert>;
        if (id && !category) return <Alert>Kategori tidak ditemukan.</Alert>;
        return (
            <CategoryForm
                category={category}
                submitLabel={id ? 'Simpan' : 'Tambah'}
                busy={actions.busy}
                onSubmit={handleSubmit}
                onCancel={() => router.push(BACK_URL)}
            />
        );
    }

    return (
        <AdminLayout userName={user.name} onLogout={logout}>
            <div className="mx-auto max-w-3xl space-y-4">
                <button
                    type="button"
                    onClick={() => router.push(BACK_URL)}
                    className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-primary"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Kembali ke Daftar Petugas
                </button>
                <h1 className="text-2xl font-bold text-primary">{id ? 'Ubah Kategori' : 'Tambah Kategori'}</h1>
                {actions.error && <Alert>{actions.error}</Alert>}
                <section className="rounded-2xl bg-white p-6 shadow-sm">{renderForm()}</section>
                <p className="text-xs leading-relaxed text-slate-600">
                    Aturan berlaku untuk jadwal yang dibuat sesudah diubah. Jam selesai yang lebih kecil dari jam
                    masuk berarti selesai keesokan harinya.
                </p>
            </div>
        </AdminLayout>
    );
}