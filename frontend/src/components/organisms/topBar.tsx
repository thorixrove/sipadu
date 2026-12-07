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
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{title}</p>
                    <p className="truncate text-xs text-white/70">
                        {userName} · {roleLabel}
                    </p>
                </div>
                <Button variant="outline" onClick={onLogout} aria-label="Keluar">
                    <LogOut className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Keluar</span>
                </Button>
            </div>
        </header>
    );
}