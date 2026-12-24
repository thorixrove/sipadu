import {
    PASSWORD_MASK,
    formatDateId,
    groupSchedule,
    initialPasswordMessage,
    izinAdminMessage,
    plottingAdminMessage,
    replacementAssignedMessage,
    swapAbsenteeMessage,
    swapReplacementMessage,
    todayReminder,
    tomorrowReminder,
} from './message-templates';
import { configureWindow, resetWindowConfig } from '../attendances/utils/attendance-window';

const duty = {
    name: 'Olivia',
    date: '2026-12-08',
    startTime: '08:00',
    endTime: '16:00',
    partners: ['Amelia'],
    appUrl: 'https://sipadu.example.id',
};

describe('message-templates', () => {
    it('format tanggal Indonesia', () => {
        expect(formatDateId('2026-12-08')).toBe('Selasa, 8 Desember 2026');
    });

    it('template dari admin dipakai, dan jam konfirmasi mengikuti pengaturan waktu', () => {
        configureWindow({ deadlineAfterStartMinutes: 120 });
        try {
            const text = todayReminder(duty, 'Hai {nama}, konfirmasi sebelum {batas_konfirmasi} WIT. {rekan_jaga}');
            expect(text).toBe('Hai Olivia, konfirmasi sebelum 10.00 WIT. Rekan jaga: Amelia');
        } finally {
            resetWindowConfig();
        }
    });


    it('pesan hari ini memuat nama, jam, rekan jaga, batas konfirmasi, dan tautan', () => {
        const text = todayReminder(duty);
        expect(text).toContain('Halo Olivia');
        expect(text).toContain('*hari ini*');
        expect(text).toContain('Selasa, 8 Desember 2026');
        expect(text).toContain('08.00 - 16.00 WIT');
        expect(text).toContain('Rekan jaga: Amelia');
        expect(text).toContain('pukul 11.00 WIT');
        expect(text).toContain('https://sipadu.example.id');
    });

    it('pesan jaga sendiri bila tidak ada rekan', () => {
        expect(todayReminder({ ...duty, partners: [] })).toContain('Anda berjaga sendiri.');
    });

    it('pengingat besok memuat jam absen dibuka (07.00)', () => {
        const text = tomorrowReminder(duty);
        expect(text).toContain('*besok*');
        expect(text).toContain('pukul 07.00 WIT');
    });

    it('pesan penunjukan pengganti memuat nama yang digantikan dan batas konfirmasi pengganti', () => {
        const text = replacementAssignedMessage({
            name: 'Amelia',
            original: 'Olivia',
            category: 'PST',
            date: '2026-12-08',
            startTime: '08:00',
            endTime: '16:00',
            deadlineAt: new Date('2026-12-08T12:00:00+09:00'),
            appUrl: 'https://sipadu.example.id',
        });
        expect(text).toContain('Halo Amelia');
        expect(text).toContain('*pengganti* Olivia');
        expect(text).toContain('paling lambat pukul 12.00 WIT');
    });

    it('pesan tukar jadwal: pengganti tahu tanggal yang digantikan dan tanggal jaganya yang pindah', () => {
        const text = swapReplacementMessage({
            name: 'Amelia',
            original: 'Olivia',
            category: 'PST',
            date: '2026-12-21',
            startTime: '08:00',
            endTime: '16:00',
            movedDate: '2026-12-28',
            deadlineAt: new Date('2026-12-21T12:00:00+09:00'),
            appUrl: 'https://sipadu.example.id',
        });
        expect(text).toContain('Halo Amelia');
        expect(text).toContain('menggantikan Olivia pada jadwal jaga PST');
        expect(text).toContain('Senin, 21 Desember 2026');
        expect(text).toContain('jadwal jaga Anda semula (Senin, 28 Desember 2026) dipindahkan ke Olivia');
        expect(text).toContain('paling lambat pukul 12.00 WIT');
    });

    it('pesan tukar jadwal: petugas yang absen tahu penyebab, penggantinya, dan jadwal barunya', () => {
        const base = {
            name: 'Olivia',
            category: 'PST',
            date: '2026-12-21',
            replacement: 'Amelia',
            movedDate: '2026-12-28',
            movedStartTime: '09:00',
            movedEndTime: '17:00',
            appUrl: 'https://sipadu.example.id',
        };
        const izin = swapAbsenteeMessage({ ...base, reason: 'IZIN' });
        expect(izin).toContain('Anda mengajukan izin');
        expect(izin).toContain('digantikan oleh Amelia');
        expect(izin).toContain('Senin, 28 Desember 2026');
        expect(izin).toContain('Pukul 09.00 - 17.00 WIT');

        expect(swapAbsenteeMessage({ ...base, reason: 'TIDAK_KONFIRMASI' })).toContain(
            'Anda tidak mengonfirmasi kehadiran',
        );
    });

    it('pesan plotting untuk admin sesuai hasilnya', () => {
        const base = {
            petugas: 'Olivia',
            category: 'PST',
            date: '2026-12-08',
            appUrl: 'https://sipadu.example.id',
        };
        const assigned = plottingAdminMessage({ ...base, result: 'DITUNJUK', replacement: 'Amelia' });
        expect(assigned).toContain('Sistem menunjuk Amelia');
        expect(assigned).not.toContain('secara manual');

        const none = plottingAdminMessage({ ...base, result: 'TIDAK_ADA_KANDIDAT', replacement: null });
        expect(none).toContain('Tidak ada petugas pengganti');
        expect(none).toContain('secara manual');

        const failed = plottingAdminMessage({
            ...base,
            result: 'PENGGANTI_TIDAK_KONFIRMASI',
            replacement: null,
        });
        expect(failed).toContain('*Pengganti Tidak Mengonfirmasi*');

        const swapped = plottingAdminMessage({
            ...base,
            result: 'DITUKAR',
            reason: 'IZIN',
            replacement: 'Amelia',
            movedDate: '2026-12-28',
        });
        expect(swapped).toContain('Mengajukan izin');
        expect(swapped).toContain('Amelia menggantikan pada tanggal ini, dan Olivia dipindah ke Senin, 28 Desember 2026');
        expect(swapped).not.toContain('secara manual');
    });

    it('pesan izin untuk admin memuat petugas, kategori, alasan, dan usulan pengganti', () => {
        const base = {
            petugas: 'Olivia',
            category: 'PST',
            date: '2026-12-08',
            startTime: '08:00',
            endTime: '16:00',
            reason: 'Anak sakit',
            appUrl: 'https://sipadu.example.id',
        };
        const withProposal = izinAdminMessage({ ...base, replacement: 'Amelia' });
        expect(withProposal).toContain('*Pengajuan Izin* - Olivia (PST)');
        expect(withProposal).toContain('Alasan: Anak sakit');
        expect(withProposal).toContain('Usulan pengganti: Amelia');
        expect(withProposal).toContain('https://sipadu.example.id');
        expect(izinAdminMessage({ ...base, replacement: null })).toContain('Usulan pengganti: belum ada');
    });

    it('pesan grup memuat nama kategori bila diberikan', () => {
        const text = groupSchedule({
            date: '2026-12-08',
            category: 'PST',
            startTime: '08:00',
            endTime: '16:00',
            people: [{ name: 'Olivia', izin: false }],
        });
        expect(text).toContain('*Jadwal Jaga PST - Selasa, 8 Desember 2026*');
    });

    it('pesan grup: daftar bernomor, izin diberi tanda, tanpa nomor HP', () => {
        const text = groupSchedule({
            date: '2026-12-08',
            category: 'TESTEGA',
            startTime: '08:00',
            endTime: '16:00',
            people: [
                { name: 'Olivia', izin: false },
                { name: 'Amelia', izin: true },
            ],
        });
        expect(text).toContain('*Jadwal Jaga TESTEGA - Selasa, 8 Desember 2026*');
        expect(text).toContain('1. Olivia');
        expect(text).toContain('2. Amelia (izin)');
        expect(text).not.toMatch(/\d{9,}/);
    });

    it('pesan password memuat kredensial; versi samaran tidak memuat password asli', () => {
        const base = { name: 'Budi', username: '081234567890', appUrl: 'https://sipadu.example.id' };
        expect(initialPasswordMessage({ ...base, password: 'Rahasia123' })).toContain(
            'Password awal: Rahasia123',
        );
        const masked = initialPasswordMessage({ ...base, password: PASSWORD_MASK });
        expect(masked).toContain(`Password awal: ${PASSWORD_MASK}`);
        expect(masked).not.toContain('Rahasia123');
    });
});