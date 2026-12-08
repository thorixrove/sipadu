import Label from '@/components/atoms/label';
import Select, { type SelectProps } from '@/components/atoms/select';

interface SelectFieldProps extends SelectProps {
    id: string;
    label: string;
    error?: string | null;
}

export default function SelectField({
    id,
    label,
    error,
    children,
    ...selectProps
}: SelectFieldProps) {
    const errorId = `${id}-error`;
    return (
        <div className="space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            <Select
                id={id}
                hasError={Boolean(error)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                {...selectProps}
            >
                {children}
            </Select>
            {error && (
                <p id={errorId} className="text-xs text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}