import type { ReactNode } from 'react';
import BrandHeader from '@/components/molecules/brandHeader';

// Kerangka halaman sebelum masuk sistem (login, ganti password).
export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <main className="relative flex min-h-screen items-center justify-center bg-primary-dark p-4">
            {/* Foto gedung: file public/images/bg-gedung.jpg. Bila belum ada, yang tampil hanya warna biru. */}
            <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: "url('/images/bg-gedung.jpg')" }}
                aria-hidden="true"
            />
            <div
                className="absolute inset-0 bg-gradient-to-b from-primary/85 to-primary-dark/90"
                aria-hidden="true"
            />

            <div className="relative w-full max-w-3xl rounded-xl bg-white p-6 shadow-xl sm:p-8">
                <BrandHeader />
                <div className="md:grid md:grid-cols-2 md:items-center md:gap-8">
                    {/* Logo: file public/images/logo-bps.png */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src="/images/logo-bps.png"
                        alt="Logo BPS Provinsi Papua Barat"
                        className="mx-auto mb-6 h-auto w-44 md:mb-0 md:w-full md:max-w-xs"
                    />
                    <div>{children}</div>
                </div>
            </div>
        </main>
    );
}