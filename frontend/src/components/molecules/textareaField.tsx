import Label from '@/components/atoms/label';
import Textarea, { type TextareaProps } from '@/components/atoms/textarea';

interface TextareaFieldProps extends TextareaProps {
    id: string;
    label: string;
    error?: string | null;
    hint?: string;
}

export default function TextareaField({
    id,
    label,
    error,
    hint,
    ...textareaProps
}: TextareaFieldProps) {
    const errorId = `${id}-error`;
    return (
        <div className="space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            <Textarea
                id={id}
                hasError={Boolean(error)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                {...textareaProps}
            />
            {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
            {error && (
                <p id={errorId} className="text-xs text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}