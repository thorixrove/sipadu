import type { ComponentType } from 'react';
import { cn } from '@/lib/cn';

type StatTone = 'neutral' | 'success' | 'warning' | 'danger';

interface StatCardProps {
    label: string;
    value: number;
    caption: string;
    tone: StatTone;
    icon: ComponentType<{ className?: string }>;
}

const toneClasses: Record<StatTone, string> = {
    neutral: 'text-slate-800',
    success: 'text-success',
    warning: 'text-orange-500',
    danger: 'text-danger',
};

export default function StatCard({ label, value, caption, tone, icon: Icon }: StatCardProps) {
    return (
        <div className="rounded-xl border border-slate-300 bg-slate-50 p-4">
            <div className="flex items-center gap-3">
                <Icon className={cn('size-9 shrink-0', toneClasses[tone])} />
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">{label}</p>
                    <p className="text-3xl font-bold leading-tight text-slate-900">{value}</p>
                    <p className="text-[11px] text-slate-500">{caption}</p>
                </div>
            </div>
        </div>
    );
}