import { CircleAlert, CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type AlertVariant = 'error' | 'success';

const styles: Record<AlertVariant, string> = {
    error: 'border-danger/30 bg-red-50 text-red-800',
    success: 'border-success/30 bg-green-50 text-green-800',
};

export default function Alert({
    variant = 'error',
    children,
}: {
    variant?: AlertVariant;
    children: ReactNode;
}) {
    const Icon = variant === 'error' ? CircleAlert : CircleCheck;
    return (
        <div
            role={variant === 'error' ? 'alert' : 'status'}
            className={cn(
                'flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm',
                styles[variant],
            )}
        >
            <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{children}</span>
        </div>
    );
}