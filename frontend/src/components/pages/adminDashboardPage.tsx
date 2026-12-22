'use client';

import { useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Input from '@/components/atoms/input';
import PageLoader from '@/components/molecules/pageLoader';
import StatCards from '@/components/organisms/statCards';
import TodayTable from '@/components/organisms/todayTable';
import AdminLayout from '@/components/templates/adminLayout';
import { useDashboard } from '@/hooks/useDashboard';
import { useLogout } from '@/hooks/useLogout';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { formatDateLong, todayWit } from '@/lib/date';
import Select from '@/components/atoms/select';
import { useCategories } from '@/hooks/useCategories';

export default function AdminDashboardPage() {
    const { user, error: authError } = useRequireAuth({ role: 'ADMIN' });
    const logout = useLogout();
    // Kosong = hari ini (ditentukan server).
    const [date, setDate] = useState('');
    // Kosong = semua kategori.
    const [categoryId, setCategoryId] = useState('');
    const categories = useCategories();
    const dashboard = useDashboard(date, categoryId);

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    const data = dashboard.data;
    const shownDate = data?.date ?? date;
    const isToday = shownDate === todayWit();

    return (
        <AdminLayout userName={user.name} onLogout={logout}>
            <div className="mx-auto max-w-6xl space-y-5">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Halo, {user.name}!</h1>
                    <p className="text-sm text-slate-600">
                        Selamat datang di Sistem Informasi Penjadwalan Petugas Terpadu (SIPADU)
                    </p>
                </div>

                {dashboard.error && <Alert>{dashboard.error}</Alert>}
                {data && <StatCards totals={data.totals} />}

                <section
                    className="space-y-3 rounded-xl bg-white p-4 shadow-sm sm:p-5"
                    aria-labelledby="today-title"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 id="today-title" className="text-lg font-semibold text-primary">
                                {isToday ? 'Daftar Petugas Hari Ini' : 'Daftar Petugas'}
                            </h2>
                            {shownDate && <p className="text-sm text-slate-600">{formatDateLong(shownDate)}</p>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Select
                                aria-label="Filter kategori"
                                className="w-auto"
                                value={categoryId}
                                onChange={(event) => setCategoryId(event.target.value)}
                            >
                                <option value="">Semua kategori</option>
                                {categories.categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </Select>
                            <Input
                                type="date"
                                aria-label="Pilih tanggal"
                                className="w-auto"
                                value={shownDate}
                                onChange={(event) => event.target.value && setDate(event.target.value)}
                            />
                            {date !== '' && !isToday && (
                                <Button variant="secondary" onClick={() => setDate('')}>
                                    Hari ini
                                </Button>
                            )}
                        </div>
                    </div>
                    <TodayTable items={data?.items ?? []} loading={dashboard.loading} />
                </section>
            </div>
        </AdminLayout>
    );
}