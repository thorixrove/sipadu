// Satu posisi jaga di depan milik petugas yang belum berjaga, dan bisa ditukar.
export interface SwapOption {
    userId: string;
    assignmentId: string;
    // Tanggal jaga (YYYY-MM-DD).
    date: string;
}

// Memilih pasangan tukar secara acak di antara petugas yang memenuhi syarat.
// - Petugas yang diusulkan oleh yang izin didahulukan bila ada di daftar.
// - Petugas yang punya beberapa posisi di depan memakai yang paling dekat tanggalnya.
// Mengembalikan null bila tidak ada pilihan.
export function pickSwapPartner(
    options: SwapOption[],
    preferredUserId: string | null,
    random: () => number = Math.random,
): SwapOption | null {
    if (options.length === 0) return null;

    // Satu wakil per petugas: posisi jaga terdekat (urutan tanggal YYYY-MM-DD sama dengan urutan waktu).
    const nearest = new Map<string, SwapOption>();
    for (const option of options) {
        const current = nearest.get(option.userId);
        if (!current || option.date < current.date) nearest.set(option.userId, option);
    }

    if (preferredUserId && nearest.has(preferredUserId)) return nearest.get(preferredUserId) ?? null;

    const pool = [...nearest.values()];
    return pool[Math.floor(random() * pool.length)];
}