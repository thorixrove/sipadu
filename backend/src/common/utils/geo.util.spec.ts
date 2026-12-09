import { distanceMeters } from './geo.util';

describe('distanceMeters', () => {
    it('titik yang sama berjarak 0', () => {
        const point = { latitude: -0.8615, longitude: 134.062 };
        expect(distanceMeters(point, point)).toBe(0);
    });

    it('menghitung jarak kira-kira 111 km untuk selisih 1 derajat lintang', () => {
        const km =
            distanceMeters({ latitude: 0, longitude: 134 }, { latitude: 1, longitude: 134 }) / 1000;
        expect(km).toBeGreaterThan(110.5);
        expect(km).toBeLessThan(111.8);
    });

    it('jarak kecil (sekitar 100 m) dihitung wajar', () => {
        const meters = distanceMeters(
            { latitude: -0.8615, longitude: 134.062 },
            { latitude: -0.8615 + 0.0009, longitude: 134.062 },
        );
        expect(meters).toBeGreaterThan(95);
        expect(meters).toBeLessThan(105);
    });
});