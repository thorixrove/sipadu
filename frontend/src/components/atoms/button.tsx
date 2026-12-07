import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import Spinner from './spinner';

type ButtonVariant = 'primary' | 'accent' | 'outline';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    loading?: boolean;
    fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
    primary: 'bg-primary text-white hover:bg-primary-dark focus-visible:ring-primary',
    accent: 'bg-accent text-white hover:bg-accent-dark focus-visible:ring-accent',
    outline: 'border border-white/60 text-white hover:bg-white/10 focus-visible:ring-white',
};

export default function Button({
    variant = 'primary',
    loading = false,
    fullWidth = false,
    disabled,
    className,
    children,
    type = 'button',
    ...rest
}: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            aria-busy={loading}
            className={cn(
                'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
                'disabled:cursor-not-allowed disabled:opacity-60',
                variantClasses[variant],
                fullWidth && 'w-full',
                className,
            )}
            {...rest}
        >
            {loading && <Spinner />}
            {children}
        </button>
    );
}