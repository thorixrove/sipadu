import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export default function Checkbox({
    className,
    ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
    return (
        <input
            type="checkbox"
            className={cn('size-4 rounded border-slate-400 accent-primary', className)}
            {...rest}
        />
    );
}