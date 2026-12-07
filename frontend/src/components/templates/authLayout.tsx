import type { ReactNode } from 'react';
import BrandHeader from '@/components/molecules/brandHeader';

// Kerangka halaman sebelum masuk sistem (login, ganti password).
export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-primary to-primary-dark p-4">
            <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl sm:p-8">
                <BrandHeader />
                {children}
            </div>
        </main>
    );
}