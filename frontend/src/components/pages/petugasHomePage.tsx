'use client';

import Alert from '@/components/atoms/alert';
import PageLoader from '@/components/molecules/pageLoader';
import DashboardLayout from '@/components/templates/dashboardLayout';
import { useLogout } from '@/hooks/useLogout';
import { useRequireAuth } from '@/hooks/useRequireAuth';

// Sementara: kerangka halaman petugas. Jadwal dan konfirmasi dibuat pada langkah berikutnya.
export default function PetugasHomePage() {
    const { user, error } = useRequireAuth({ role: 'PETUGAS' });
    const logout = useLogout();

    if (error) return <Alert>{error}</Alert>;
    if (!user) return <PageLoader />;

    return (
        <DashboardLayout title="SIPADU" userName={user.name} roleLabel="Petugas" onLogout={logout}>
            <section className="rounded-xl bg-white p-6 shadow-sm">
                <h1 className="text-xl font-bold text-slate-900">Halo, {user.name}!</h1>
                <p className="mt-1 text-sm text-slate-600">
                    Selamat datang di Sistem Informasi Penjadwalan Petugas Terpadu (SIPADU).
                </p>
            </section>
        </DashboardLayout>
    );
}