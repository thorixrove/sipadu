import { BellRing, CalendarCheck, MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import BrandHeader from '@/components/molecules/brandHeader';

interface AuthLayoutProps {
    children: ReactNode;
    // Judul dan keterangan di atas form (opsional; halaman ganti password memakai judul sendiri).
    title?: string;
    subtitle?: string;
}

const FEATURES = [
    { icon: CalendarCheck, text: 'Jadwal jaga tersusun otomatis dan merata' },
    { icon: BellRing, text: 'Pengingat langsung lewat WhatsApp' },
    { icon: MapPin, text: 'Bukti hadir dengan foto dan lokasi' },
];

// Kerangka halaman sebelum masuk sistem (login, ganti password).
export default function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-primary-dark p-4 sm:p-6">
            {/* Foto gedung: file public/images/bg-gedung.jpg. Bila belum ada, yang tampil hanya warna biru. */}
            <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: "url('/images/bg-gedung.jpg')" }}
                aria-hidden="true"
            />
            <div
                className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary-dark/90 to-navy/90"
                aria-hidden="true"
            />
            {/* Hiasan lingkaran lembut */}
            <div
                className="absolute -left-24 -top-24 size-72 rounded-full bg-white/10 blur-3xl"
                aria-hidden="true"
            />
            <div
                className="absolute -bottom-32 -right-20 size-80 rounded-full bg-accent/20 blur-3xl"
                aria-hidden="true"
            />

            <div className="relative grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl md:grid-cols-5">
                {/* Panel kiri: identitas aplikasi (disembunyikan di layar kecil) */}
                <aside className="hidden flex-col justify-between bg-gradient-to-br from-primary to-navy p-8 text-white md:col-span-2 md:flex">
                    <div>
                        {/* Logo: file public/images/logo-bps.png */}
                        <div className="inline-block rounded-xl bg-white p-3 shadow-md">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src="/images/logo-bps.png"
                                alt="Logo BPS Provinsi Papua Barat"
                                className="h-auto w-36"
                            />
                        </div>
                        <h1 className="mt-8 text-3xl font-bold tracking-wide">SIPADU</h1>
                        <p className="mt-1 text-sm text-white/80">
                            Sistem Informasi Penjadwalan Petugas Terpadu
                        </p>
                    </div>

                    <ul className="mt-10 space-y-4">
                        {FEATURES.map(({ icon: Icon, text }) => (
                            <li key={text} className="flex items-center gap-3 text-sm text-white/90">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                                    <Icon className="size-4" aria-hidden="true" />
                                </span>
                                {text}
                            </li>
                        ))}
                    </ul>

                    <p className="mt-10 text-xs text-white/60">BPS Provinsi Papua Barat</p>
                </aside>

                {/* Panel kanan: form */}
                <section className="p-6 sm:p-10 md:col-span-3">
                    <div className="md:hidden">
                        <BrandHeader />
                    </div>
                    {title && (
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
                            {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
                        </div>
                    )}
                    {children}
                </section>
            </div>
        </main>
    );
}