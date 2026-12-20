export interface ReplacementCandidate {
    id: string;
    // Jumlah jaga petugas ini pada periode (bulan) yang sama dengan jadwal yang digantikan.
    dutiesThisPeriod: number;
}

// Memilih satu pengganti secara acak. Yang beban jaganya paling sedikit pada periode itu didahulukan
// (idealnya yang belum jaga sama sekali), lalu dipilih acak di antara yang setara.
// Mengembalikan null bila tidak ada kandidat.
export function pickReplacement(
    candidates: ReplacementCandidate[],
    random: () => number = Math.random,
): string | null {
    if (candidates.length === 0) return null;
    const lowest = Math.min(...candidates.map((candidate) => candidate.dutiesThisPeriod));
    const pool = candidates.filter((candidate) => candidate.dutiesThisPeriod === lowest);
    return pool[Math.floor(random() * pool.length)].id;
}