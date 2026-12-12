import { resolveRange } from './report-range';

const base = { year: 2026, month: 12, quarter: 4 };

describe('resolveRange', () => {
    it('bulanan: satu bulan dengan nama bulan Indonesia', () => {
        expect(resolveRange({ ...base, scope: 'monthly' })).toEqual({
            from: '2026-12',
            to: '2026-12',
            label: 'Desember 2026',
            fileSlug: '2026-12',
        });
    });

    it('bulanan: bulan satu digit diberi angka 0 di depan', () => {
        expect(resolveRange({ ...base, scope: 'monthly', month: 3 }).from).toBe('2026-03');
    });

    it.each([
        [1, '2026-01', '2026-03', 'Triwulan I 2026'],
        [2, '2026-04', '2026-06', 'Triwulan II 2026'],
        [3, '2026-07', '2026-09', 'Triwulan III 2026'],
        [4, '2026-10', '2026-12', 'Triwulan IV 2026'],
    ])('triwulan %i = %s s.d. %s', (quarter, from, to, label) => {
        expect(resolveRange({ ...base, scope: 'quarterly', quarter })).toMatchObject({
            from,
            to,
            label,
        });
    });

    it('tahunan: Januari sampai Desember', () => {
        expect(resolveRange({ ...base, scope: 'yearly' })).toEqual({
            from: '2026-01',
            to: '2026-12',
            label: 'Tahun 2026',
            fileSlug: '2026',
        });
    });

    it('rentang bisa dibandingkan sebagai teks (dipakai di query database)', () => {
        const { from, to } = resolveRange({ ...base, scope: 'quarterly', quarter: 2 });
        expect('2026-05' >= from && '2026-05' <= to).toBe(true);
        expect('2026-07' >= from && '2026-07' <= to).toBe(false);
    });
});