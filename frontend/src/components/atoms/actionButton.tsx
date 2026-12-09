import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type ActionTone = 'success' | 'warning';

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    tone: ActionTone;
}

const tones: Record<ActionTone, string> = {
    success: 'bg-success text-white hover:bg-green-600 focus-visible:ring-success',
    warning: 'bg-warning text-slate-900 hover:bg-amber-400 focus-visible:ring-warning',
};

// Tombol besar untuk aksi utama petugas (Hadir / Izin).
export default function ActionButton({
    tone,
    className,
    children,
    type = 'button',
    ...rest
}: ActionButtonProps) {
    return (
        <button
            type={type}
            className={cn(
                'rounded-full px-4 py-3 text-sm font-bold tracking-wide transition',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
                'disabled:cursor-not-allowed disabled:opacity-40',
                tones[tone],
                className,
            )}
            {...rest}
        >
            {children}
        </button>
    );
}