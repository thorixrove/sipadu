import { getWindow, formatWitTime } from '../attendances/utils/attendance-window';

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

export interface DutyMessageInput {
    name: string;
    date: string;
    startTime: string;
    endTime: string;
    partners: string[];
    appUrl: string;
}

function dutyLines({ date, startTime, endTime, partners }: DutyMessageInput): string {
    const partnerLine =
        partners.length > 0 ? `Rekan jaga: ${partners.join(', ')}` : 'Anda berjaga sendiri.';
    return `${formatDateId(date)}\nPukul ${clock(startTime)} - ${clock(endTime)} WIT\n${partnerLine}`;
}

// Pesan pribadi pada hari jaga.
export function todayReminder(input: DutyMessageInput): string {
    const deadline = formatWitTime(getWindow(input.date, input.startTime).deadlineAt);
    return [
        `Halo ${input.name}, jadwal jaga Anda *hari ini*:`,
        dutyLines(input),
        '',
        `Mohon konfirmasi Hadir atau Izin di SIPADU paling lambat pukul ${deadline} WIT. Tanpa konfirmasi, status otomatis menjadi Tidak Hadir.`,
        input.appUrl,
    ].join('\n');
}

// Pengingat pribadi sehari sebelumnya.
export function tomorrowReminder(input: DutyMessageInput): string {
    const opens = formatWitTime(getWindow(input.date, input.startTime).opensAt);
    return [
        `Halo ${input.name}, pengingat: jadwal jaga Anda *besok*:`,
        dutyLines(input),
        '',
        `Absen (foto + lokasi) dibuka pukul ${opens} WIT pada hari jaga. Bila berhalangan, ajukan Izin lewat SIPADU.`,
        input.appUrl,
    ].join('\n');
}

export interface GroupMessageInput {
    date: string;
    // Nama kategori petugas (PST, TESTEGA, dst); bila ada, ikut di judul pesan.
    category?: string;
    startTime: string;
    endTime: string;
    people: { name: string; izin: boolean }[];
}

// Pesan ke grup: siapa saja yang jaga hari ini (tanpa nomor HP).
export function groupSchedule({
    date,
    category,
    startTime,
    endTime,
    people,
}: GroupMessageInput): string {
    const lines = people.map(
        (person, index) => `${index + 1}. ${person.name}${person.izin ? ' (izin)' : ''}`,
    );
    return [
        `*Jadwal Jaga ${category ? `${category} - ` : ''}${formatDateId(date)}*`,
        `Pukul ${clock(startTime)} - ${clock(endTime)} WIT`,
        ...lines,
    ].join('\n');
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
export function replacementAssignedMessage(input: ReplacementMessageInput): string {
    return [
        `Halo ${input.name}, Anda ditunjuk sebagai *pengganti* ${input.original} yang tidak mengonfirmasi jadwal jaga ${input.category}:`,
        `${formatDateId(input.date)}\nPukul ${clock(input.startTime)} - ${clock(input.endTime)} WIT`,
        '',
        `Mohon konfirmasi Hadir atau Izin di SIPADU paling lambat pukul ${formatWitTime(input.deadlineAt)} WIT. Tanpa konfirmasi, status otomatis menjadi Tidak Hadir.`,
        input.appUrl,
    ].join('\n');
}

export type PlottingResult = 'DITUNJUK' | 'TIDAK_ADA_KANDIDAT' | 'PENGGANTI_TIDAK_KONFIRMASI';

export interface PlottingAdminMessageInput {
    result: PlottingResult;
    // Petugas yang tidak mengonfirmasi (atau pengganti yang juga tidak mengonfirmasi).
    petugas: string;
    category: string;
    date: string;
    replacement: string | null;
    appUrl: string;
}

// Pesan ke admin: hasil plotting otomatis.
export function plottingAdminMessage(input: PlottingAdminMessageInput): string {
    const where = `${input.category}, ${formatDateId(input.date)}`;
    const manual = `Mohon sesuaikan jadwal secara manual di ${input.appUrl}`;

    if (input.result === 'PENGGANTI_TIDAK_KONFIRMASI') {
        return [
            `*Pengganti Tidak Mengonfirmasi* - ${input.petugas} (${where})`,
            'Petugas pengganti hasil plotting otomatis juga tidak mengonfirmasi sampai batas waktunya.',
            '',
            manual,
        ].join('\n');
    }

    const head = `*Plotting Otomatis* - ${input.petugas} tidak mengonfirmasi jadwal (${where})`;
    if (input.result === 'DITUNJUK') {
        return [
            head,
            `Sistem menunjuk ${input.replacement} sebagai pengganti. Tidak perlu tindakan, kecuali Anda ingin mengubahnya di ${input.appUrl}`,
        ].join('\n');
    }
    return [head, 'Tidak ada petugas pengganti yang tersedia di kategori ini.', '', manual].join('\n');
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
export function izinAdminMessage(input: IzinAdminMessageInput): string {
    return [
        `*Pengajuan Izin* - ${input.petugas} (${input.category})`,
        `Jadwal: ${formatDateId(input.date)}, pukul ${clock(input.startTime)} - ${clock(input.endTime)} WIT`,
        `Alasan: ${input.reason}`,
        `Usulan pengganti: ${input.replacement ?? 'belum ada'}`,
        '',
        `Mohon sesuaikan jadwal secara manual di ${input.appUrl}`,
    ].join('\n');
}


export interface PasswordMessageInput {
    name: string;
    username: string;
    password: string;
    appUrl: string;
}

export const PASSWORD_MASK = '********';

export function initialPasswordMessage(input: PasswordMessageInput): string {
    return [
        `Halo ${input.name}, akun SIPADU Anda sudah dibuat.`,
        `Username: ${input.username}`,
        `Password awal: ${input.password}`,
        '',
        `Masuk di ${input.appUrl} dan ganti password saat login pertama.`,
    ].join('\n');
}