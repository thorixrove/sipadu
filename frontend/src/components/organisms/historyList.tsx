import StatusBadge from '@/components/atoms/statusBadge';
import { formatDateLong } from '@/lib/date';
import type { MyAssignment } from '@/types/mySchedule';

export default function HistoryList({ items }: { items: MyAssignment[] }) {
    if (items.length === 0) return null;

    return (
        <section className="overflow-hidden rounded-3xl bg-white shadow-sm" aria-labelledby="history-title">
            <h2 id="history-title" className="bg-primary px-4 py-3 text-center font-bold text-white">
                Riwayat Jadwal
            </h2>
            <div className="overflow-x-auto">
                <table className="w-full min-w-xl text-center text-sm">
                    <thead className="bg-sky-50 text-slate-900">
                        <tr>
                            {['No', 'Tanggal', 'Jam Jaga', 'Rekan Jaga', 'Status'].map((head) => (
                                <th key={head} scope="col" className="px-3 py-2 font-semibold">
                                    {head}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                        {items.map((item, index) => (
                            <tr key={item.id} className="hover:bg-sky-50/60">
                                <td className="px-3 py-2">{index + 1}</td>
                                <td className="px-3 py-2">{formatDateLong(item.date)}</td>
                                <td className="whitespace-nowrap px-3 py-2">
                                    {item.startTime.replace(':', '.')} - {item.endTime.replace(':', '.')}
                                </td>
                                <td className="px-3 py-2">{item.partners.join(', ') || '-'}</td>
                                <td className="px-3 py-2">
                                    <StatusBadge status={item.status} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}