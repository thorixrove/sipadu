import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    tone: 'primary' | 'secondary';
}

const tones = {
    primary: 'bg-primary text-white shadow-lg shadow-primary/25 hover:bg-primary-dark',
    secondary: 'bg-white text-primary ring-1 ring-inset ring-primary/25 hover:bg-sky-50',
};

// Tombol besar untuk aksi utama petugas (Konfirmasi, Hadir, Izin).
export default function ActionButton({ tone, className, type = 'button', ...rest }: ActionButtonProps) {
    return (
        <button
            type={type}
            className={cn(
                'flex min-h-20 flex-col items-center justify-center gap-2 rounded-2xl px-3 py-3 text-sm font-bold transition',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none disabled:ring-0',
                tones[tone],
                className,
            )}
            {...rest}
        />
    );
}