import { AttendanceStatus } from '@prisma/client';
import {
    configureWindow,
    getWindow,
    isPastDeadline,
    resetWindowConfig,
    resolveActions,
} from './attendance-window';

// 2026-12-07 jam masuk 08.00 WIT = 2026-12-06T23:00:00Z
const DATE = '2026-12-07';
const at = (time: string) => new Date(`${DATE}T${time}+09:00`);

describe('getWindow', () => {
    it('absen dibuka 07.00 dan batas konfirmasi 11.00 WIT', () => {
        const { opensAt, deadlineAt } = getWindow(DATE, '08:00');
        expect(opensAt.toISOString()).toBe(at('07:00:00').toISOString());
        expect(deadlineAt.toISOString()).toBe(at('11:00:00').toISOString());
    });
});

describe('isPastDeadline', () => {
    it('tepat pukul 11.00 sudah lewat, semenit sebelumnya belum', () => {
        expect(isPastDeadline(DATE, '08:00', at('10:59:00'))).toBe(false);
        expect(isPastDeadline(DATE, '08:00', at('11:00:00'))).toBe(true);
    });
});

describe('batas konfirmasi sesuai pengaturan admin', () => {
    afterEach(() => resetWindowConfig());

    it('mengikuti nilai yang disetel', () => {
        configureWindow({ deadlineAfterStartMinutes: 120 });
        expect(getWindow(DATE, '08:00').deadlineAt.toISOString()).toBe(at('10:00:00').toISOString());
        expect(isPastDeadline(DATE, '08:00', at('09:59:00'))).toBe(false);
        expect(isPastDeadline(DATE, '08:00', at('10:00:00'))).toBe(true);
    });

    it('kembali ke 11.00 setelah disetel ulang', () => {
        configureWindow({ deadlineAfterStartMinutes: 120 });
        resetWindowConfig();
        expect(getWindow(DATE, '08:00').deadlineAt.toISOString()).toBe(at('11:00:00').toISOString());
    });
});

describe('batas konfirmasi khusus (pengganti hasil plotting)', () => {
    const override = at('12:00:00');

    it('memakai batas khusus bila ada', () => {
        expect(getWindow(DATE, '08:00', override).deadlineAt.toISOString()).toBe(override.toISOString());
        expect(isPastDeadline(DATE, '08:00', at('11:30:00'), override)).toBe(false);
        expect(isPastDeadline(DATE, '08:00', at('12:00:00'), override)).toBe(true);
    });

    it('pengganti masih boleh hadir setelah 11.00 selama batas khusus belum lewat', () => {
        const result = resolveActions(AttendanceStatus.MENUNGGU, DATE, '08:00', at('11:30:00'), override);
        expect(result.canHadir).toBe(false); // belum konfirmasi
        expect(result.canIzin).toBe(true);
    });
});

describe('resolveActions', () => {
    const pending = AttendanceStatus.MENUNGGU;

    it('sebelum absen dibuka: hanya izin yang boleh, dengan pesan jam buka', () => {
        const result = resolveActions(pending, DATE, '08:00', at('06:59:00'), null, true);
        expect(result.canHadir).toBe(false);
        expect(result.canIzin).toBe(true);
        expect(result.message).toContain('07.00 WIT');
    });

    it('selama jendela: hadir dan izin boleh', () => {
        const result = resolveActions(pending, DATE, '08:00', at('09:30:00'), null, true);
        expect(result).toEqual({ canHadir: true, canIzin: true, message: null });
    });

    it('terlambat tapi sebelum batas (10.59) masih boleh hadir', () => {
        expect(resolveActions(pending, DATE, '08:00', at('10:59:00'), null, true).canHadir).toBe(true);
        // Tanpa konfirmasi, batasnya 05.00.
        expect(resolveActions(pending, DATE, '08:00', at('05:00:00')).canIzin).toBe(false);
    });

    it('lewat batas: tidak ada aksi', () => {
        const result = resolveActions(pending, DATE, '08:00', at('11:00:00'));
        expect(result.canHadir).toBe(false);
        expect(result.canIzin).toBe(false);
    });

    it('jadwal hari kemarin yang belum dikonfirmasi sudah tertutup', () => {
        const result = resolveActions(pending, '2026-12-06', '08:00', at('09:00:00'));
        expect(result.canHadir).toBe(false);
        expect(result.canIzin).toBe(false);
    });

    it.each([AttendanceStatus.HADIR, AttendanceStatus.IZIN])('status %s sudah final', (status) => {
        const result = resolveActions(status, DATE, '08:00', at('09:00:00'));
        expect(result.canHadir || result.canIzin).toBe(false);
        expect(result.message).toContain('sudah mengonfirmasi');
    });

    it('status Tidak Hadir dijelaskan', () => {
        const result = resolveActions(AttendanceStatus.TIDAK_HADIR, DATE, '08:00', at('12:00:00'));
        expect(result.message).toContain('Tidak Hadir');
    });
});