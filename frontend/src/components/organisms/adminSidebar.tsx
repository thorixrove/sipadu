'use client';

import { Bell, CalendarDays, ClipboardList, LayoutDashboard, LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType } from 'react';
import { adminNavItems } from '@/lib/adminNav';
import { cn } from '@/lib/cn';

interface AdminSidebarProps {
    open: boolean;
    onClose: () => void;
    onLogout: () => void;
}

const icons: Record<string, ComponentType<{ className?: string }>> = {
    Dashboard: LayoutDashboard,
    'Manajemen Jadwal': CalendarDays,
    'Rekap Jadwal': ClipboardList,
    Notifikasi: Bell,
};

export default function AdminSidebar({ open, onClose, onLogout }: AdminSidebarProps) {
    const pathname = usePathname();

    return (
        <aside
            className={cn(
                'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-white transition-[transform,visibility]',
                'md:visible md:sticky md:top-0 md:h-screen md:translate-x-0',
                // Saat tertutup di layar kecil, menu disembunyikan penuh agar tidak bisa difokus lewat keyboard.
                open ? 'visible translate-x-0' : 'invisible -translate-x-full',
            )}
        >
            <div className="border-b border-white/15 px-5 py-5">
                <p className="text-[10px] font-medium uppercase tracking-wide text-white/70">
                    Badan Pusat Statistik Provinsi Papua Barat
                </p>
                <p className="mt-1 text-xl font-bold">SIPADU</p>
            </div>

            <nav aria-label="Menu admin" className="flex-1 space-y-1 p-3">
                {adminNavItems.map((item) => {
                    const Icon = icons[item.label] ?? LayoutDashboard;
                    const active = pathname === item.href;
                    const base = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium';

                    if (item.disabled) {
                        return (
                            <span
                                key={item.href}
                                aria-disabled="true"
                                className={cn(base, 'cursor-not-allowed text-white/40')}
                            >
                                <Icon className="size-5" />
                                {item.label}
                                <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px]">
                                    Segera
                                </span>
                            </span>
                        );
                    }
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onClose}
                            aria-current={active ? 'page' : undefined}
                            className={cn(base, active ? 'bg-white/20' : 'hover:bg-white/10')}
                        >
                            <Icon className="size-5" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            <div className="border-t border-white/15 p-3">
                <button
                    type="button"
                    onClick={onLogout}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                    <LogOut className="size-5" aria-hidden="true" />
                    Keluar
                </button>
            </div>
        </aside>
    );
}