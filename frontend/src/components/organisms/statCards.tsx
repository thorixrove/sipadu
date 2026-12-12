import { CircleAlert, CircleCheck, CircleX, Users } from 'lucide-react';
import StatCard from '@/components/molecules/statCard';
import type { DashboardData } from '@/types/report';

export default function StatCards({ totals }: { totals: DashboardData['totals'] }) {
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
                label="Total Petugas"
                value={totals.activePetugas}
                caption="Petugas aktif"
                tone="neutral"
                icon={Users}
            />
            <StatCard
                label="Hadir"
                value={totals.hadir}
                caption="Dalam bulan ini"
                tone="success"
                icon={CircleCheck}
            />
            <StatCard
                label="Izin"
                value={totals.izin}
                caption="Dalam bulan ini"
                tone="warning"
                icon={CircleAlert}
            />
            <StatCard
                label="Tidak Hadir"
                value={totals.tidakHadir}
                caption="Dalam bulan ini"
                tone="danger"
                icon={CircleX}
            />
        </div>
    );
}