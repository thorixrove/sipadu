'use client';

import { Menu } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import IconButton from '@/components/atoms/iconButton';
import AdminSidebar from '@/components/organisms/adminSidebar';

interface AdminLayoutProps {
    userName: string;
    onLogout: () => void;
    children: ReactNode;
}

// Kerangka halaman admin: sidebar (menjadi menu geser di layar kecil) + konten.
export default function AdminLayout({ userName, onLogout, children }: AdminLayoutProps) {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <div className="min-h-screen bg-surface md:flex">
            <AdminSidebar open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={onLogout} />
            {menuOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/40 md:hidden"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                />
            )}

            <div className="min-w-0 flex-1">
                <header className="flex items-center gap-3 bg-white px-4 py-3 shadow-sm md:hidden">
                    <IconButton label="Buka menu" onClick={() => setMenuOpen(true)}>
                        <Menu className="size-5" aria-hidden="true" />
                    </IconButton>
                    <span className="truncate text-sm font-semibold text-slate-900">{userName}</span>
                </header>
                <main className="p-4 sm:p-6">{children}</main>
            </div>
        </div>
    );
}