import { cn } from '@/lib/cn';
import type { NotificationStatus } from '@/types/notification';

const meta: Record<NotificationStatus, { label: string; className: string }> = {
    SENT: { label: 'Terkirim', className: 'bg-green-100 text-green-800' },
    PENDING: { label: 'Dalam Antrean', className: 'bg-amber-100 text-amber-800' },
    FAILED: { label: 'Gagal', className: 'bg-red-100 text-red-800' },
};

export default function NotificationStatusBadge({ status }: { status: NotificationStatus }) {
    const { label, className } = meta[status];
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                className,
            )}
        >
            {label}
        </span>
    );
}