import { AttendanceStatus } from '@prisma/client';
import { PlanAssignment, planNotifications } from './notification-planner';

const TODAY = '2026-12-08';
const TOMORROW = '2026-12-09';
const at = (date: string, time: string) => new Date(`${date}T${time}+09:00`);

function assignment(
    overrides: Partial<PlanAssignment> & { id: string; name: string },
): PlanAssignment {
    return {
        userId: `user-${overrides.id}`,
        phone: `6281200000${overrides.id}`,
        isActive: true,
        status: AttendanceStatus.MENUNGGU,
        autoPlotted: false,
        deadlineAt: null,
        scheduleId: 'jadwal-1',
        category: 'TESTEGA',
        date: TODAY,
        startTime: '08:00',
        endTime: '16:00',
        ...overrides,
    };
}

const olivia = assignment({ id: '1', name: 'Olivia' });
const amelia = assignment({ id: '2', name: 'Amelia' });
const besok = assignment({ id: '3', name: 'Budi', date: TOMORROW });

function plan(
    time: string,
    assignments: PlanAssignment[],
    groupTarget: string | null = 'grup-kantor',
    date = TODAY,
) {
    return planNotifications({
        now: at(date, time),
        today: TODAY,
        tomorrow: TOMORROW,
        assignments,
        groupTarget,
        appUrl: 'https://sipadu.example.id',
    });
}

describe('planNotifications', () => {
    it('sebelum 07.00 tidak ada pesan hari ini', () => {
        expect(plan('06:59', [olivia, amelia])).toEqual([]);
    });

    it('pukul 07.00: satu pesan pribadi per petugas + satu pesan grup', () => {
        const result = plan('07:00', [olivia, amelia]);
        expect(result.map((r) => r.dedupeKey).sort()).toEqual([
            `grup:jadwal-1`,
            'pribadi:1:hari-h',
            'pribadi:2:hari-h',
        ]);
        const personal = result.find((r) => r.dedupeKey === 'pribadi:1:hari-h')!;
        expect(personal.target).toBe('62812000001');
        expect(personal.message).toContain('Rekan jaga: Amelia');
        const group = result.find((r) => r.dedupeKey.startsWith('grup:'))!;
        expect(group.target).toBe('grup-kantor');
        expect(group.userId).toBeNull();
    });

    it('tanpa grup terkonfigurasi: hanya pesan pribadi', () => {
        const result = plan('07:30', [olivia, amelia], null);
        expect(result).toHaveLength(2);
        expect(result.every((r) => r.dedupeKey.startsWith('pribadi:'))).toBe(true);
    });

    it('petugas yang sudah izin/hadir tidak dikirimi pengingat pribadi, tetapi tetap ada di pesan grup', () => {
        const izin = { ...amelia, status: AttendanceStatus.IZIN };
        const result = plan('08:00', [olivia, izin]);
        expect(
            result.filter((r) => r.dedupeKey.startsWith('pribadi:')).map((r) => r.dedupeKey),
        ).toEqual(['pribadi:1:hari-h']);
        expect(result.find((r) => r.dedupeKey.startsWith('grup:'))!.message).toContain('Amelia (izin)');
    });

    it('petugas nonaktif tidak dikirimi pesan pribadi', () => {
        const result = plan('08:00', [olivia, { ...amelia, isActive: false }]);
        expect(result.filter((r) => r.dedupeKey.startsWith('pribadi:'))).toHaveLength(1);
    });

    it('setelah batas konfirmasi (11.00) tidak ada pengingat hari ini lagi', () => {
        expect(plan('11:00', [olivia, amelia])).toEqual([]);
        expect(plan('10:59', [olivia, amelia]).length).toBeGreaterThan(0);
    });

    it('pengingat besok baru keluar pukul 16.00 dan hanya untuk jadwal besok', () => {
        expect(plan('15:59', [besok])).toEqual([]);
        const result = plan('16:00', [olivia, besok]);
        expect(result.map((r) => r.dedupeKey)).toEqual(['pribadi:3:h-1']);
        expect(result[0].message).toContain('*besok*');
    });

    it('pengganti hasil plotting otomatis tidak diberi pengingat biasa', () => {
        const pengganti = assignment({ id: '6', name: 'Rina', autoPlotted: true, deadlineAt: at(TODAY, '12:00:00') });
        // Hanya pesan grup, tanpa pengingat pribadi.
        expect(plan('09:00', [pengganti]).map((item) => item.userId)).toEqual([null]);
    });

    it('hasil tukar jadwal untuk tanggal mendatang (tanpa batas khusus) tetap diberi pengingat biasa', () => {
        const hasilTukar = assignment({ id: '7', name: 'Sari', autoPlotted: true, deadlineAt: null });
        expect(plan('09:00', [hasilTukar]).length).toBeGreaterThan(0);
    });

    it('rekan jaga tidak memuat petugas yang izin atau tidak hadir; penggantinya tampil', () => {
        const izin = assignment({ id: '2', name: 'Amelia', status: AttendanceStatus.IZIN });
        const tidakHadir = assignment({ id: '3', name: 'Doni', status: AttendanceStatus.TIDAK_HADIR });
        const pengganti = assignment({ id: '8', name: 'Rina', autoPlotted: true, deadlineAt: null });

        const result = plan('07:00', [olivia, izin, tidakHadir, pengganti]);

        const personal = result.find((r) => r.dedupeKey === 'pribadi:1:hari-h')!;
        expect(personal.message).toContain('Rekan jaga: Rina');
        expect(personal.message).not.toContain('Amelia');
        expect(personal.message).not.toContain('Doni');
    });

    it('dua kategori pada hari yang sama: pesan grup terpisah dan rekan jaga hanya dari kategori sama', () => {
        const rina = assignment({ id: '4', name: 'Rina', scheduleId: 'jadwal-2', category: 'PST' });
        const doni = assignment({ id: '5', name: 'Doni', scheduleId: 'jadwal-2', category: 'PST' });
        const result = plan('07:00', [olivia, amelia, rina, doni]);

        const groupKeys = result.map((r) => r.dedupeKey).filter((key) => key.startsWith('grup:'));
        expect(groupKeys.sort()).toEqual(['grup:jadwal-1', 'grup:jadwal-2']);

        const groupPst = result.find((r) => r.dedupeKey === 'grup:jadwal-2')!;
        expect(groupPst.message).toContain('PST');
        expect(groupPst.message).toContain('Rina');
        expect(groupPst.message).not.toContain('Olivia');

        const personal = result.find((r) => r.dedupeKey === 'pribadi:4:hari-h')!;
        expect(personal.message).toContain('Rekan jaga: Doni');
        expect(personal.message).not.toContain('Olivia');
    });

    it('idempoten: kunci yang sama untuk pemanggilan berulang', () => {
        const first = plan('07:00', [olivia, amelia]).map((r) => r.dedupeKey);
        const second = plan('09:00', [olivia, amelia]).map((r) => r.dedupeKey);
        expect(second).toEqual(first);
    });

    it('tidak ada jadwal: tidak ada pesan', () => {
        expect(plan('12:00', [])).toEqual([]);
    });
});