import { LogOut } from 'lucide-react';
import Button from '@/components/atoms/button';

interface TopBarProps {
    title: string;
    userName: string;
    roleLabel: string;
    onLogout: () => void;
}

export default function TopBar({ title, userName, roleLabel, onLogout }: TopBarProps) {
    return (
        <header className="bg-navy text-white">
            <div className="mx-auto flex max-w-[96rem] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
                <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/logo-bps-ikon.png" alt="Logo BPS" className="h-auto w-10 shrink-0" />
                    <div className="min-w-0 border-l border-white/25 pl-3">
                        <p className="text-base font-bold leading-tight">{title}</p>
                        <p className="truncate text-xs text-white/75">Sistem Informasi Penjadwalan Petugas Terpadu</p>
                    </div>
                </div>
                <Button variant="outline" onClick={onLogout} aria-label={`Keluar (${userName}, ${roleLabel})`}>
                    <LogOut className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Keluar</span>
                </Button>
            </div>
        </header>
    );
}