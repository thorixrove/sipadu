import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    hasError?: boolean;
}

export default function Input({ hasError = false, className, ...rest }: InputProps) {
    return (
        <input
            className={cn(
                'block w-full rounded-lg border bg-slate-100 px-3 py-2.5 text-sm text-slate-900',
                'placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2',
                'disabled:cursor-not-allowed disabled:opacity-60',
                hasError
                    ? 'border-danger focus:ring-danger/40'
                    : 'border-slate-300 focus:border-primary focus:ring-primary/40',
                className,
            )}
            {...rest}
        />
    );
}