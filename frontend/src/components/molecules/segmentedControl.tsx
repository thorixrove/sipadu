import { cn } from '@/lib/cn';

interface Option<T extends string> {
    value: T;
    label: string;
}

interface SegmentedControlProps<T extends string> {
    label: string;
    options: Option<T>[];
    value: T;
    onChange: (value: T) => void;
}

// Pilihan tunggal berbentuk tab (misalnya Bulanan / Triwulan / Tahunan).
export default function SegmentedControl<T extends string>({
    label,
    options,
    value,
    onChange,
}: SegmentedControlProps<T>) {
    return (
        <div
            role="tablist"
            aria-label={label}
            className="inline-flex overflow-hidden rounded-full border border-slate-300 bg-white"
        >
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'px-4 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                            selected ? 'bg-primary text-white' : 'text-slate-700 hover:bg-slate-100',
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}