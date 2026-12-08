import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    // Wajib: nama tombol untuk pembaca layar.
    label: string;
    tone?: 'default' | 'danger';
    children: ReactNode;
}

export default function IconButton({
    label,
    tone = 'default',
    className,
    children,
    type = 'button',
    ...rest
}: IconButtonProps) {
    return (
        <button
            type={type}
            aria-label={label}
            title={label}
            className={cn(
                'inline-flex size-8 items-center justify-center rounded-md transition',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50',
                tone === 'danger'
                    ? 'text-danger hover:bg-red-50'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                className,
            )}
            {...rest}
        >
            {children}
        </button>
    );
}