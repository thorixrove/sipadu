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