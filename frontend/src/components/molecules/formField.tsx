import type { ReactNode } from 'react';
import Input, { type InputProps } from '@/components/atoms/input';
import Label from '@/components/atoms/label';

export interface FormFieldProps extends InputProps {
    id: string;
    label: string;
    error?: string | null;
    // Elemen di sisi kanan input (misalnya tombol lihat password).
    trailing?: ReactNode;
}

export default function FormField({
    id,
    label,
    error,
    trailing,
    className,
    ...inputProps
}: FormFieldProps) {
    const errorId = `${id}-error`;
    return (
        <div className="space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            <div className="relative">
                <Input
                    id={id}
                    hasError={Boolean(error)}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                    className={trailing ? `pr-11 ${className ?? ''}` : className}
                    {...inputProps}
                />
                {trailing && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2">{trailing}</div>
                )}
            </div>
            {error && (
                <p id={errorId} className="text-xs text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}