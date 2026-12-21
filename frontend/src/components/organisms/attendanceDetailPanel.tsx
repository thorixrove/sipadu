'use client';

import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import Alert from '@/components/atoms/alert';
import StatusBadge from '@/components/atoms/statusBadge';
import Spinner from '@/components/atoms/spinner';
import { useAuthedImage } from '@/hooks/useAuthedImage';
import { attendanceService } from '@/lib/attendanceService';
import { formatDateLong, formatPhone, formatTimeWit } from '@/lib/date';
import { errorMessage } from '@/lib/errorMessage';
import type { AttendanceDetail } from '@/types/mySchedule';
import MapEmbed from '@/components/molecules/mapEmbed';

interface PanelState {
    id: string;
    detail: AttendanceDetail | null;
    error: string | null;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex justify-between gap-4 border-b border-slate-100 py-2 text-sm last:border-0">
            <dt className="shrink-0 text-slate-600">{label}</dt>
            <dd className="min-w-0 break-words text-right font-medium text-slate-900">{children}</dd>
        </div>
    );
}

// Detail kehadiran untuk admin: foto, waktu, lokasi, dan keterangan izin.
export default function AttendanceDetailPanel({ assignmentId }: { assignmentId: string }) {
    const [state, setState] = useState<PanelState | null>(null);

    useEffect(() => {
        let active = true;
        attendanceService
            .detail(assignmentId)
            .then((detail) => active && setState({ id: assignmentId, detail, error: null }))
            .catch(
                (caught: unknown) =>
                    active && setState({ id: assignmentId, detail: null, error: errorMessage(caught) }),
            );
        return () => {
            active = false;
        };
    }, [assignmentId]);

    const hasPhoto = state?.detail?.attendance != null;
    const photo = useAuthedImage(hasPhoto ? assignmentId : null);

    if (!state || state.id !== assignmentId) {
        return (
            <p
                className="flex items-center justify-center gap-2 py-8 text-sm text-slate-600"
                role="status"
            >
                <Spinner /> Memuat detail...
            </p>
        );
    }
    if (!state.detail) return <Alert>{state.error ?? 'Detail tidak dapat dimuat.'}</Alert>;

    const { detail } = state;
    const attendance = detail.attendance;

    return (
        <div className="space-y-4">
            {attendance && (
                <div className="overflow-hidden rounded-lg bg-slate-100">
                    {photo.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={photo.url}
                            alt={`Foto bukti hadir ${detail.user.name}`}
                            className="max-h-72 w-full object-contain"
                        />
                    ) : (
                        <p className="py-10 text-center text-sm text-slate-500">
                            {photo.error ? 'Foto tidak dapat dimuat.' : 'Memuat foto...'}
                        </p>
                    )}
                </div>
            )}

            <dl>
                <Row label="Nama Petugas">{detail.user.name}</Row>
                <Row label="Nomor WA">{formatPhone(detail.user.phone)}</Row>
                <Row label="Hari/Tanggal">{formatDateLong(detail.date)}</Row>
                <Row label="Status">
                    <StatusBadge status={detail.status} />
                </Row>
                {attendance && <Row label="Jam Masuk">{formatTimeWit(attendance.checkedInAt)} WIT</Row>}
                <Row label="Jumlah Izin (tahun ini)">{detail.izinCountThisYear}</Row>
                <Row label="Keterangan">{detail.izinReason ?? '-'}</Row>
                {attendance && (
                    <Row label="Lokasi">
                        <a
                            href={`https://www.google.com/maps?q=${attendance.latitude},${attendance.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary underline"
                        >
                            {attendance.latitude.toFixed(5)}, {attendance.longitude.toFixed(5)}
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                    </Row>
                )}
            </dl>

            {attendance && (
                <MapEmbed
                    latitude={attendance.latitude}
                    longitude={attendance.longitude}
                    label={`Peta lokasi absen ${detail.user.name}`}
                />
            )}
        </div>
    );
}