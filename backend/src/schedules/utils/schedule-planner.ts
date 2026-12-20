export interface PlanCandidate {
    id: string;
    // Tanggal jaga terakhir sebelum bulan ini (null bila belum pernah jaga).
    lastDutyDate: string | null;
    // Jumlah jaga dalam 12 bulan terakhir (izin tidak dihitung). Yang paling sedikit didahulukan.
    dutyCount: number;
}

export interface PlanSlot {
    date: string;
    // Jumlah petugas yang masih dibutuhkan pada tanggal itu.
    needed: number;
}

export interface PlanInput {
    slots: PlanSlot[];
    candidates: PlanCandidate[];
    random?: () => number;
}

export interface PlanDay {
    date: string;
    userIds: string[];
}

export interface PlanResult {
    days: PlanDay[];
    unfilledDates: string[];
    unassignedUserIds: string[];
}

function compareLastDuty(a: string | null, b: string | null): number {
    if (a === b) return 0;
    if (a === null) return -1;
    if (b === null) return 1;
    return a < b ? -1 : 1;
}

// Beban jaga lebih sedikit didahulukan; bila sama, yang jaga terakhirnya paling lama.
function compareLoad(a: PlanCandidate, b: PlanCandidate): number {
    if (a.dutyCount !== b.dutyCount) return a.dutyCount - b.dutyCount;
    return compareLastDuty(a.lastDutyDate, b.lastDutyDate);
}

// Urutan giliran: yang belum pernah jaga paling depan, lalu yang jaga terakhirnya paling lama.
// Petugas dengan giliran sama diacak agar tidak selalu berurutan sama.
function buildRotationQueue(candidates: PlanCandidate[], random: () => number): PlanCandidate[] {
    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.sort(compareLoad)
}

// Membagi petugas ke tanggal-tanggal jaga. Setiap petugas hanya dipakai sekali (maks 1 jaga per bulan).
// Tanggal yang tidak bisa terisi penuh karena petugas kurang dilaporkan di unfilledDates.
export function buildSchedulePlan({
    slots,
    candidates,
    random = Math.random,
}: PlanInput): PlanResult {
    const queue = buildRotationQueue(candidates, random);
    const days: PlanDay[] = [];
    const unfilledDates: string[] = [];
    let cursor = 0;

    const ordered = [...slots].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    for (const slot of ordered) {
        if (queue.length - cursor >= slot.needed) {
            days.push({
                date: slot.date,
                userIds: queue.slice(cursor, cursor + slot.needed).map((candidate) => candidate.id),
            });
            cursor += slot.needed;
        } else {
            unfilledDates.push(slot.date);
        }
    }

    return {
        days,
        unfilledDates,
        unassignedUserIds: queue.slice(cursor).map((candidate) => candidate.id),
    };
}