import { cn } from '@/lib/cn';

// Pengganti kolom password: hanya menunjukkan apakah password awal sudah diganti petugas.
export default function PasswordStatusBadge({ mustChange }: { mustChange: boolean }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                mustChange ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800',
            )}
        >
            {mustChange ? 'Belum diganti' : 'Sudah diganti'}
        </span>
    );
}