import { ChevronLeft, ChevronRight } from 'lucide-react';
import IconButton from '@/components/atoms/iconButton';
import { periodLabel } from '@/lib/date';

interface MonthSwitcherProps {
    period: string;
    onPrevious: () => void;
    onNext: () => void;
}

export default function MonthSwitcher({ period, onPrevious, onNext }: MonthSwitcherProps) {
    return (
        <div className="flex items-center gap-1">
            <IconButton label="Bulan sebelumnya" onClick={onPrevious}>
                <ChevronLeft className="size-5" aria-hidden="true" />
            </IconButton>
            <span
                className="min-w-36 text-center text-sm font-semibold text-slate-900"
                aria-live="polite"
            >
                {periodLabel(period)}
            </span>
            <IconButton label="Bulan berikutnya" onClick={onNext}>
                <ChevronRight className="size-5" aria-hidden="true" />
            </IconButton>
        </div>
    );
}