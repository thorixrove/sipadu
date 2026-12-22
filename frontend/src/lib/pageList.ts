// Item daftar halaman: nomor halaman, atau penanda bagian yang dilewati ("...").
export type PageItem = number | 'gap-start' | 'gap-end';

// Paginasi bernomor: selalu memuat halaman pertama dan terakhir. Bila halaman banyak, hanya sekitar halaman
// aktif yang ditampilkan dan jumlah item dijaga tetap 7 supaya letak tombol tidak bergeser.
export function buildPageList(page: number, totalPages: number): PageItem[] {
    const last = Math.max(totalPages, 1);
    const all = Array.from({ length: last }, (_, index) => index + 1);
    if (last <= 7) return all;

    if (page <= 4) return [...all.slice(0, 5), 'gap-end', last];
    if (page >= last - 3) return [1, 'gap-start', ...all.slice(last - 5)];
    return [1, 'gap-start', page - 1, page, page + 1, 'gap-end', last];
}