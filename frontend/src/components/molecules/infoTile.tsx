import type { LucideIcon } from 'lucide-react';

interface InfoTileProps {
    icon: LucideIcon;
    label: string;
    value: string;
}

// Kotak kecil berisi ikon, label, dan nilai (dipakai di kartu jadwal petugas).
export default function InfoTile({ icon: Icon, label, value }: InfoTileProps) {
    return (
        <div className="flex items-center gap-3 rounded-xl bg-sky-50 px-3 py-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-primary">
                <Icon className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="break-words text-sm font-semibold text-slate-900">{value}</p>
            </div>
        </div>
    );
}