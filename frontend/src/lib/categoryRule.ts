import type { Category } from '@/types/category';

// "08:00" menjadi "08.00".
const clock = (time: string) => time.replace(':', '.');

export function hoursLabel(startTime: string, endTime: string): string {
    return `${clock(startTime)}-${clock(endTime)}`;
}

// Ringkasan aturan jadwal kategori, contoh: "2 petugas per hari, pukul 08.00-16.00 WIT".
export function ruleLabel(category: Pick<Category, 'shiftSize' | 'startTime' | 'endTime'>): string {
    return `${category.shiftSize} petugas per hari, pukul ${hoursLabel(category.startTime, category.endTime)} WIT`;
}