import { ExternalLink } from 'lucide-react';

interface MapEmbedProps {
    latitude: number;
    longitude: number;
    // Keterangan singkat untuk pembaca layar.
    label: string;
}

// Selisih koordinat untuk bingkai peta (sekitar 300 meter di sekeliling titik).
const SPAN = 0.003;

// Peta OpenStreetMap dengan penanda lokasi absen. Memakai bingkai tanam bawaan OpenStreetMap,
// jadi tidak butuh pustaka tambahan maupun kunci API.
export default function MapEmbed({ latitude, longitude, label }: MapEmbedProps) {
    const bbox = [longitude - SPAN, latitude - SPAN, longitude + SPAN, latitude + SPAN].join('%2C');
    const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude}%2C${longitude}`;
    const link = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=18/${latitude}/${longitude}`;

    return (
        <div className="space-y-1.5">
            <div className="overflow-hidden rounded-lg border border-slate-200">
                <iframe
                    title={label}
                    src={src}
                    loading="lazy"
                    className="h-56 w-full"
                    referrerPolicy="no-referrer"
                />
            </div>
            <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary underline"
            >
                Lihat peta lebih besar
                <ExternalLink className="size-3" aria-hidden="true" />
            </a>
        </div>
    );
}