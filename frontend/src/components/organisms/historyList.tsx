import StatusBadge from '@/components/atoms/statusBadge';
import { formatDateLong } from '@/lib/date';
import type { MyAssignment } from '@/types/mySchedule';

export default function HistoryList({ items }: { items: MyAssignment[] }) {
    if (items.length === 0) return null;

    return (
        <section className="rounded-2xl bg-white p-4 shadow-sm" aria-labelledby="history-title">
            <h2 id="history-title" className="text-lg font-semibold text-slate-900">
                Riwayat Jaga
            </h2>
            <ul className="mt-2 divide-y divide-slate-100">
                {items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <span className="text-slate-700">{formatDateLong(item.date)}</span>
                        <StatusBadge status={item.status} />
                    </li>
                ))}
            </ul>
        </section>
    );
}