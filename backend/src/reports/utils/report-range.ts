export type RecapScope = 'monthly' | 'quarterly' | 'yearly';

export const MONTH_NAMES = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

const ROMAN = ['I', 'II', 'III', 'IV'];

export interface ReportRangeInput {
    scope: RecapScope;
    year: number;
    month: number;
    quarter: number;
}

export interface ReportRange {
    // Periode awal dan akhir (inklusif) berformat YYYY-MM.
    from: string;
    to: string;
    label: string;
    // Potongan untuk nama file, misalnya 2026-12 atau 2026-tw4.
    fileSlug: string;
}

const pad = (value: number) => String(value).padStart(2, '0');

export function resolveRange({ scope, year, month, quarter }: ReportRangeInput): ReportRange {
    if (scope === 'monthly') {
        const period = `${year}-${pad(month)}`;
        return {
            from: period,
            to: period,
            label: `${MONTH_NAMES[month - 1]} ${year}`,
            fileSlug: period,
        };
    }

    if (scope === 'quarterly') {
        const firstMonth = (quarter - 1) * 3 + 1;
        return {
            from: `${year}-${pad(firstMonth)}`,
            to: `${year}-${pad(firstMonth + 2)}`,
            label: `Triwulan ${ROMAN[quarter - 1]} ${year}`,
            fileSlug: `${year}-tw${quarter}`,
        };
    }

    return { from: `${year}-01`, to: `${year}-12`, label: `Tahun ${year}`, fileSlug: String(year) };
}