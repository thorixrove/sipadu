import { formatWitTime, getWindow, type TimingRules } from '../attendances/utils/attendance-window';
import { renderTemplate, TEMPLATE_DEFINITIONS, type TemplateKey } from './message-template-defaults';

const longDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
});

export function formatDateId(date: string): string {
    return longDate.format(new Date(`${date}T00:00:00.000Z`));
}

const clock = (time: string) => time.replace(':', '.');

// Setiap fungsi di bawah menyusun nilai variabel, lalu menerjemahkan template.
// Template boleh diisi dari pengaturan admin; bila tidak, memakai isi bawaan.
const defaultBody = (key: TemplateKey) => TEMPLATE_DEFINITIONS[key].body;

export interface DutyMessageInput {
    rules?: TimingRules;
    name: string;
    date: string;
    startTime: string;
    endTime: string;
    partners: string[];
    appUrl: string;
}

function dutyVars(input: DutyMessageInput): Record<string, string> {
    return {
        nama: input.name,
        tanggal: formatDateId(input.date),
        jam_mulai: clock(input.startTime),
        jam_selesai: clock(input.endTime),
        rekan_jaga:
            input.partners.length > 0
                ? `Rekan jaga: ${input.partners.join(', ')}`
                : 'Anda berjaga sendiri.',
        tautan: input.appUrl,
    };
}

// Pesan pribadi pada hari jaga.
export function todayReminder(input: DutyMessageInput, template = defaultBody('PRIBADI_HARI_H')): string {
    return renderTemplate(template, {
        ...dutyVars(input),
        batas_konfirmasi: formatWitTime(getWindow(input.date, input.startTime, null, input.rules).deadlineAt),
    });
}

// Pengingat pribadi sehari sebelumnya.
export function tomorrowReminder(
    input: DutyMessageInput,
    template = defaultBody('PRIBADI_H_MIN_1'),
): string {
    return renderTemplate(template, {
        ...dutyVars(input),
        absen_dibuka: formatWitTime(getWindow(input.date, input.startTime, null, input.rules).opensAt),
        batas_konfirmasi: formatWitTime(getWindow(input.date, input.startTime, null, input.rules).confirmBy),
    });
}

export interface GroupMessageInput {
    date: string;
    // Nama kategori petugas (PST, TESTEGA, dst).
    category: string;
    startTime: string;
    endTime: string;
    people: { name: string; izin: boolean }[];
}

// Pesan ke grup: siapa saja yang jaga hari ini (tanpa nomor HP).
export function groupSchedule(input: GroupMessageInput, template = defaultBody('GRUP')): string {
    const lines = input.people.map(
        (person, index) => `${index + 1}. ${person.name}${person.izin ? ' (izin)' : ''}`,
    );
    return renderTemplate(template, {
        kategori: input.category,
        tanggal: formatDateId(input.date),
        jam_mulai: clock(input.startTime),
        jam_selesai: clock(input.endTime),
        daftar_petugas: lines.join('\n'),
    });
}

export interface ReplacementMessageInput {
    name: string;
    // Petugas yang tidak mengonfirmasi dan digantikan.
    original: string;
    category: string;
    date: string;
    startTime: string;
    endTime: string;
    // Batas konfirmasi khusus pengganti.
    deadlineAt: Date;
    appUrl: string;
}

// Pesan ke petugas yang ditunjuk otomatis sebagai pengganti.
export function replacementAssignedMessage(
    input: ReplacementMessageInput,
    template = defaultBody('PENGGANTI'),
): string {
    return renderTemplate(template, {
        nama: input.name,
        petugas_digantikan: input.original,
        kategori: input.category,
        tanggal: formatDateId(input.date),
        jam_mulai: clock(input.startTime),
        jam_selesai: clock(input.endTime),
        batas_konfirmasi: formatWitTime(input.deadlineAt),
        tautan: input.appUrl,
    });
}

export type PlottingResult =
    | 'DITUNJUK'
    | 'DITUKAR'
    | 'TIDAK_ADA_KANDIDAT'
    | 'PENGGANTI_TIDAK_KONFIRMASI';

// Penyebab petugas ditukar: mengajukan izin, atau tidak mengonfirmasi sampai batas waktu.
export type SwapReason = 'IZIN' | 'TIDAK_KONFIRMASI';

export interface PlottingAdminMessageInput {
    result: PlottingResult;
    // Petugas yang tidak mengonfirmasi (atau pengganti yang juga tidak mengonfirmasi).
    petugas: string;
    category: string;
    date: string;
    replacement: string | null;
    // Hasil tukar jadwal: penyebab dan tanggal jadwal baru petugas yang absen.
    reason?: SwapReason;
    movedDate?: string;
    appUrl: string;
}

// Kalimat hasil plotting; bagian yang bergantung pada hasil tidak bisa diubah lewat template.
function plottingOutcome(input: PlottingAdminMessageInput): { judul: string; hasil: string } {
    const manual = `Mohon sesuaikan jadwal secara manual di ${input.appUrl}`;
    switch (input.result) {
        case 'PENGGANTI_TIDAK_KONFIRMASI':
            return {
                judul: '*Pengganti Tidak Mengonfirmasi*',
                hasil: `Petugas pengganti hasil plotting otomatis juga tidak mengonfirmasi sampai batas waktunya. ${manual}`,
            };
        case 'TIDAK_ADA_KANDIDAT':
            return {
                judul: '*Plotting Otomatis*',
                hasil: `Tidak mengonfirmasi jadwal. Tidak ada petugas pengganti yang tersedia di kategori ini. ${manual}`,
            };
        case 'DITUKAR':
            return {
                judul: '*Plotting Otomatis*',
                hasil: `${input.reason === 'IZIN' ? 'Mengajukan izin' : 'Tidak mengonfirmasi jadwal'}. Sistem menukar posisi jaga: ${input.replacement} menggantikan pada tanggal ini, dan ${input.petugas} dipindah ke ${formatDateId(input.movedDate ?? '')}. Tidak perlu tindakan, kecuali Anda ingin mengubahnya di ${input.appUrl}`,
            };
        default:
            return {
                judul: '*Plotting Otomatis*',
                hasil: `Tidak mengonfirmasi jadwal. Sistem menunjuk ${input.replacement} sebagai pengganti. Tidak perlu tindakan, kecuali Anda ingin mengubahnya di ${input.appUrl}`,
            };
    }
}

// Pesan ke admin: hasil plotting otomatis.
export function plottingAdminMessage(
    input: PlottingAdminMessageInput,
    template = defaultBody('PLOTTING_ADMIN'),
): string {
    return renderTemplate(template, {
        ...plottingOutcome(input),
        petugas: input.petugas,
        kategori: input.category,
        tanggal: formatDateId(input.date),
        tautan: input.appUrl,
    });
}

export interface SwapReplacementMessageInput {
    name: string;
    // Petugas yang izin atau tidak hadir dan digantikan.
    original: string;
    category: string;
    // Tanggal dan jam jaga yang digantikan.
    date: string;
    startTime: string;
    endTime: string;
    // Tanggal jaga semula milik pengganti, kini dipindahkan ke petugas yang digantikan.
    movedDate: string;
    deadlineAt: Date;
    appUrl: string;
}

// Pesan ke petugas yang belum berjaga dan ditukar otomatis menjadi pengganti.
export function swapReplacementMessage(
    input: SwapReplacementMessageInput,
    template = defaultBody('TUKAR_PENGGANTI'),
): string {
    return renderTemplate(template, {
        nama: input.name,
        petugas_digantikan: input.original,
        kategori: input.category,
        tanggal: formatDateId(input.date),
        jam_mulai: clock(input.startTime),
        jam_selesai: clock(input.endTime),
        tanggal_semula: formatDateId(input.movedDate),
        batas_konfirmasi: formatWitTime(input.deadlineAt),
        tautan: input.appUrl,
    });
}

export interface SwapAbsenteeMessageInput {
    name: string;
    reason: SwapReason;
    category: string;
    // Tanggal jaga semula (yang kini digantikan).
    date: string;
    replacement: string;
    // Jadwal baru petugas ini.
    movedDate: string;
    movedStartTime: string;
    movedEndTime: string;
    appUrl: string;
}

// Pesan ke petugas yang izin atau tidak hadir: posisinya ditukar dan ini jadwal barunya.
export function swapAbsenteeMessage(
    input: SwapAbsenteeMessageInput,
    template = defaultBody('TUKAR_PETUGAS'),
): string {
    return renderTemplate(template, {
        nama: input.name,
        sebab: input.reason === 'IZIN' ? 'Anda mengajukan izin' : 'Anda tidak mengonfirmasi kehadiran',
        kategori: input.category,
        tanggal_semula: formatDateId(input.date),
        pengganti: input.replacement,
        tanggal: formatDateId(input.movedDate),
        jam_mulai: clock(input.movedStartTime),
        jam_selesai: clock(input.movedEndTime),
        tautan: input.appUrl,
    });
}

export interface IzinAdminMessageInput {
    petugas: string;
    category: string;
    date: string;
    startTime: string;
    endTime: string;
    reason: string;
    replacement: string | null;
    appUrl: string;
}

// Pesan ke admin: ada petugas yang mengajukan izin, jadwal perlu disesuaikan.
export function izinAdminMessage(
    input: IzinAdminMessageInput,
    template = defaultBody('IZIN_ADMIN'),
): string {
    return renderTemplate(template, {
        petugas: input.petugas,
        kategori: input.category,
        tanggal: formatDateId(input.date),
        jam_mulai: clock(input.startTime),
        jam_selesai: clock(input.endTime),
        alasan: input.reason,
        usulan_pengganti: input.replacement ?? 'belum ada',
        tautan: input.appUrl,
    });
}

export interface PasswordMessageInput {
    name: string;
    username: string;
    password: string;
    appUrl: string;
}

export const PASSWORD_MASK = '********';

export function initialPasswordMessage(
    input: PasswordMessageInput,
    template = defaultBody('PASSWORD_AWAL'),
): string {
    return renderTemplate(template, {
        nama: input.name,
        username: input.username,
        password: input.password,
        tautan: input.appUrl,
    });
}