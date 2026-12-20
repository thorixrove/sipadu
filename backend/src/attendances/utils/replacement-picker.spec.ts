import { pickReplacement } from './replacement-picker';

describe('pickReplacement', () => {
    it('tanpa kandidat mengembalikan null', () => {
        expect(pickReplacement([])).toBeNull();
    });

    it('mendahulukan yang belum jaga pada periode itu', () => {
        const id = pickReplacement(
            [
                { id: 'a', dutiesThisPeriod: 1 },
                { id: 'b', dutiesThisPeriod: 0 },
                { id: 'c', dutiesThisPeriod: 2 },
            ],
            () => 0.99,
        );
        expect(id).toBe('b');
    });

    it('bila semua sudah jaga, memilih yang jaganya paling sedikit', () => {
        const id = pickReplacement(
            [
                { id: 'a', dutiesThisPeriod: 2 },
                { id: 'b', dutiesThisPeriod: 1 },
            ],
            () => 0,
        );
        expect(id).toBe('b');
    });

    it('memilih acak di antara yang setara', () => {
        const candidates = [
            { id: 'a', dutiesThisPeriod: 0 },
            { id: 'b', dutiesThisPeriod: 0 },
            { id: 'c', dutiesThisPeriod: 0 },
        ];
        expect(pickReplacement(candidates, () => 0)).toBe('a');
        expect(pickReplacement(candidates, () => 0.5)).toBe('b');
        expect(pickReplacement(candidates, () => 0.99)).toBe('c');
    });
});