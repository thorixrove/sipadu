import { pickSwapPartner, type SwapOption } from './swap-picker';

const option = (userId: string, date: string, assignmentId = `${userId}-${date}`): SwapOption => ({
    userId,
    assignmentId,
    date,
});

describe('pickSwapPartner', () => {
    it('tanpa pilihan mengembalikan null', () => {
        expect(pickSwapPartner([], null)).toBeNull();
    });

    it('memilih acak di antara petugas yang berbeda', () => {
        const options = [option('a', '2026-12-22'), option('b', '2026-12-23'), option('c', '2026-12-24')];

        expect(pickSwapPartner(options, null, () => 0)?.userId).toBe('a');
        expect(pickSwapPartner(options, null, () => 0.5)?.userId).toBe('b');
        expect(pickSwapPartner(options, null, () => 0.99)?.userId).toBe('c');
    });

    it('petugas dengan beberapa posisi tidak diuntungkan: tetap satu wakil dan memakai tanggal terdekat', () => {
        const options = [
            option('a', '2026-12-28'),
            option('a', '2026-12-23'),
            option('a', '2026-12-30'),
            option('b', '2026-12-24'),
        ];

        // Hanya dua petugas, jadi 0.99 memilih petugas kedua dan 0 memilih petugas pertama.
        expect(pickSwapPartner(options, null, () => 0)).toMatchObject({ userId: 'a', date: '2026-12-23' });
        expect(pickSwapPartner(options, null, () => 0.99)).toMatchObject({ userId: 'b' });
    });

    it('mendahulukan petugas yang diusulkan bila ada di daftar', () => {
        const options = [option('a', '2026-12-22'), option('b', '2026-12-23')];

        expect(pickSwapPartner(options, 'b', () => 0)?.userId).toBe('b');
    });

    it('usulan yang tidak ada di daftar diabaikan dan tetap dipilih acak', () => {
        const options = [option('a', '2026-12-22'), option('b', '2026-12-23')];

        expect(pickSwapPartner(options, 'z', () => 0)?.userId).toBe('a');
    });
});