import { Info } from 'lucide-react';
import type { NotificationStatusInfo } from '@/types/notification';

function Item({ label, value, hint }: { label: string; value: string; hint?: string }) {
    return (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="text-sm font-semibold text-slate-900">{value}</p>
            {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
        </div>
    );
}

export default function NotificationStatusCard({ info }: { info: NotificationStatusInfo }) {
    const testMode = info.provider === 'log';

    return (
        <div className="space-y-3">
            {testMode && (
                <p
                    className="flex items-start gap-2 rounded-lg bg-sky-50 px-3 py-2.5 text-sm text-sky-900"
                    role="status"
                >
                    <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>
                        <strong>Mode uji:</strong> pesan hanya dicatat di sini dan di log server, belum dikirim
                        ke WhatsApp. Penyedia pengiriman belum dipilih.
                    </span>
                </p>
            )}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Item label="Penyedia" value={testMode ? 'Mode uji (log)' : info.provider} />
                <Item
                    label="Grup WhatsApp"
                    value={info.groupConfigured ? 'Terkonfigurasi' : 'Belum diatur'}
                    hint={info.groupConfigured ? undefined : 'Isi WHATSAPP_GROUP_ID di .env backend'}
                />
                <Item label="Dalam Antrean" value={String(info.pending)} hint='Dikirim otomatis tiap 5 menit' />
                <Item label="Gagal" value={String(info.failed)} />
            </div>
        </div>
    );
}