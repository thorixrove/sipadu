// Template pesan WhatsApp: isi bawaan, daftar variabel, dan penerjemahnya.
// Admin bisa mengubah isi template; bila tidak diubah, isi di bawah inilah yang dipakai.

export const TEMPLATE_KEYS = [
    'PRIBADI_HARI_H',
    'PRIBADI_H_MIN_1',
    'GRUP',
    'PASSWORD_AWAL',
    'IZIN_ADMIN',
    'PENGGANTI',
    'TUKAR_PENGGANTI',
    'TUKAR_PETUGAS',
    'PLOTTING_ADMIN',
] as const;

export type TemplateKey = (typeof TEMPLATE_KEYS)[number];

export interface TemplateVariable {
    name: string;
    description: string;
    // Contoh nilai untuk pratinjau.
    example: string;
}

export interface TemplateDefinition {
    key: TemplateKey;
    label: string;
    description: string;
    variables: TemplateVariable[];
    // Variabel yang wajib ada di isi template (tanpanya pesan kehilangan fungsinya).
    required: string[];
    body: string;
}

export const MAX_TEMPLATE_LENGTH = 1500;

const v = (name: string, description: string, example: string): TemplateVariable => ({
    name,
    description,
    example,
});

const vName = v('nama', 'Nama petugas penerima pesan', 'Olivia');
const vDate = v('tanggal', 'Hari dan tanggal jaga', 'Selasa, 8 Desember 2026');
const vStart = v('jam_mulai', 'Jam masuk', '08.00');
const vEnd = v('jam_selesai', 'Jam selesai', '16.00');
const vPartners = v('rekan_jaga', 'Daftar rekan jaga (atau "Anda berjaga sendiri.")', 'Rekan jaga: Amelia');
const vLink = v('tautan', 'Alamat aplikasi SIPADU', 'https://sipadu.example.id');
const vCategory = v('kategori', 'Kategori petugas', 'PST');

export const TEMPLATE_DEFINITIONS: Record<TemplateKey, TemplateDefinition> = {
    PRIBADI_HARI_H: {
        key: 'PRIBADI_HARI_H',
        label: 'Pengingat hari jaga (pribadi)',
        description: 'Dikirim ke tiap petugas pada hari jaga, berisi permintaan konfirmasi.',
        variables: [
            vName,
            vDate,
            vStart,
            vEnd,
            vPartners,
            v('batas_konfirmasi', 'Jam batas konfirmasi (sekaligus jam plotting otomatis)', '11.00'),
            vLink,
        ],
        required: ['batas_konfirmasi'],
        body: [
            'Halo {nama}, jadwal jaga Anda *hari ini*:',
            '{tanggal}',
            'Pukul {jam_mulai} - {jam_selesai} WIT',
            '{rekan_jaga}',
            '',
            'Jangan lupa absen HADIR (foto + lokasi) di SIPADU paling lambat pukul {batas_konfirmasi} WIT. Tanpa absen, status otomatis menjadi Tidak Hadir.',
            '{tautan}',
        ].join('\n'),
    },
    PRIBADI_H_MIN_1: {
        key: 'PRIBADI_H_MIN_1',
        label: 'Pengingat sehari sebelumnya (pribadi)',
        description: 'Dikirim ke tiap petugas pada sore hari sebelum jaga.',
        variables: [
            vName,
            vDate,
            vStart,
            vEnd,
            vPartners,
            v('absen_dibuka', 'Jam absen (foto + lokasi) dibuka', '07.00'),
            v('batas_konfirmasi', 'Jam batas konfirmasi pada hari jaga', '05.00'),
            vLink,
        ],
        required: ['batas_konfirmasi'],
        body: [
            'Halo {nama}, pengingat: jadwal jaga Anda *besok*:',
            '{tanggal}',
            'Pukul {jam_mulai} - {jam_selesai} WIT',
            '{rekan_jaga}',
            '',
            'Absen (foto + lokasi) dibuka pukul {absen_dibuka} WIT pada hari jaga. Konfirmasi Hadir atau Izin di SIPADU paling lambat pukul {batas_konfirmasi} WIT pada hari jaga.',
            '{tautan}',
        ].join('\n'),
    },
    GRUP: {
        key: 'GRUP',
        label: 'Jadwal jaga hari ini (grup)',
        description: 'Dikirim ke grup WhatsApp, satu pesan untuk tiap kategori.',
        variables: [
            vCategory,
            vDate,
            vStart,
            vEnd,
            v('daftar_petugas', 'Daftar bernomor petugas yang jaga', '1. Olivia\n2. Amelia (izin)'),
        ],
        required: ['daftar_petugas'],
        body: [
            '*Jadwal Jaga {kategori} - {tanggal}*',
            'Pukul {jam_mulai} - {jam_selesai} WIT',
            '{daftar_petugas}',
        ].join('\n'),
    },
    PASSWORD_AWAL: {
        key: 'PASSWORD_AWAL',
        label: 'Akun baru dan password awal',
        description: 'Dikirim ke petugas saat akunnya dibuat atau password-nya di-reset.',
        variables: [
            vName,
            v('username', 'Username (email) petugas', 'olivia@bps.go.id'),
            v('password', 'Password awal', 'Ab3dEf9h'),
            vLink,
        ],
        required: ['password'],
        body: [
            'Halo {nama}, akun SIPADU Anda sudah dibuat.',
            'Username: {username}',
            'Password awal: {password}',
            '',
            'Masuk di {tautan} dan ganti password saat login pertama.',
        ].join('\n'),
    },
    IZIN_ADMIN: {
        key: 'IZIN_ADMIN',
        label: 'Pengajuan izin (ke admin)',
        description: 'Dikirim ke admin saat petugas mengajukan izin.',
        variables: [
            v('petugas', 'Nama petugas yang izin', 'Olivia'),
            vCategory,
            vDate,
            vStart,
            vEnd,
            v('alasan', 'Alasan izin', 'Anak sakit'),
            v('usulan_pengganti', 'Rekan yang diusulkan (atau "belum ada")', 'Amelia'),
            vLink,
        ],
        required: [],
        body: [
            '*Pengajuan Izin* - {petugas} ({kategori})',
            'Jadwal: {tanggal}, pukul {jam_mulai} - {jam_selesai} WIT',
            'Alasan: {alasan}',
            'Usulan pengganti: {usulan_pengganti}',
            '',
            'Mohon sesuaikan jadwal secara manual di {tautan}',
        ].join('\n'),
    },
    PENGGANTI: {
        key: 'PENGGANTI',
        label: 'Penunjukan pengganti (plotting otomatis)',
        description: 'Dikirim ke petugas yang ditunjuk otomatis menggantikan petugas yang tidak konfirmasi.',
        variables: [
            vName,
            v('petugas_digantikan', 'Petugas yang tidak mengonfirmasi', 'Olivia'),
            vCategory,
            vDate,
            vStart,
            vEnd,
            v('batas_konfirmasi', 'Jam batas konfirmasi khusus pengganti', '12.00'),
            vLink,
        ],
        required: ['batas_konfirmasi'],
        body: [
            'Halo {nama}, Anda ditunjuk sebagai *pengganti* {petugas_digantikan} yang tidak mengonfirmasi jadwal jaga {kategori}:',
            '{tanggal}',
            'Pukul {jam_mulai} - {jam_selesai} WIT',
            '',
            'Mohon konfirmasi Hadir atau Izin di SIPADU paling lambat pukul {batas_konfirmasi} WIT. Tanpa konfirmasi, status otomatis menjadi Tidak Hadir.',
            '{tautan}',
        ].join('\n'),
    },
    TUKAR_PENGGANTI: {
        key: 'TUKAR_PENGGANTI',
        label: 'Tukar jadwal: pesan ke petugas pengganti',
        description:
            'Dikirim ke petugas yang belum berjaga dan ditukar otomatis menggantikan petugas yang izin atau tidak hadir.',
        variables: [
            vName,
            v('petugas_digantikan', 'Petugas yang izin atau tidak hadir', 'Olivia'),
            vCategory,
            v('tanggal', 'Tanggal jaga yang Anda gantikan', 'Selasa, 8 Desember 2026'),
            vStart,
            vEnd,
            v('tanggal_semula', 'Tanggal jaga Anda semula (dipindahkan ke petugas tadi)', 'Senin, 21 Desember 2026'),
            v('batas_konfirmasi', 'Jam batas konfirmasi', '12.00'),
            vLink,
        ],
        required: ['batas_konfirmasi'],
        body: [
            'Halo {nama}, Anda ditunjuk menggantikan {petugas_digantikan} pada jadwal jaga {kategori}:',
            '{tanggal}',
            'Pukul {jam_mulai} - {jam_selesai} WIT',
            '',
            'Sebagai gantinya, jadwal jaga Anda semula ({tanggal_semula}) dipindahkan ke {petugas_digantikan}.',
            '',
            'Mohon konfirmasi Hadir atau Izin di SIPADU paling lambat pukul {batas_konfirmasi} WIT. Tanpa konfirmasi, status otomatis menjadi Tidak Hadir.',
            '{tautan}',
        ].join('\n'),
    },
    TUKAR_PETUGAS: {
        key: 'TUKAR_PETUGAS',
        label: 'Tukar jadwal: pesan ke petugas yang izin atau tidak hadir',
        description: 'Dikirim ke petugas yang izin atau tidak hadir, berisi tanggal jaga barunya.',
        variables: [
            vName,
            v('sebab', 'Alasan pertukaran', 'Anda mengajukan izin'),
            vCategory,
            v('tanggal_semula', 'Tanggal jaga Anda semula', 'Senin, 21 Desember 2026'),
            v('pengganti', 'Petugas yang menggantikan', 'Amelia'),
            v('tanggal', 'Tanggal jaga baru Anda', 'Senin, 28 Desember 2026'),
            vStart,
            vEnd,
            vLink,
        ],
        required: ['tanggal'],
        body: [
            'Halo {nama}, {sebab} pada jadwal jaga {kategori} ({tanggal_semula}). Posisi Anda digantikan oleh {pengganti}.',
            '',
            'Sebagai gantinya, Anda dijadwalkan jaga pada:',
            '{tanggal}',
            'Pukul {jam_mulai} - {jam_selesai} WIT',
            '{tautan}',
        ].join('\n'),
    },
    PLOTTING_ADMIN: {
        key: 'PLOTTING_ADMIN',
        label: 'Hasil plotting otomatis (ke admin)',
        description: 'Dikirim ke admin setelah sistem memproses petugas yang tidak mengonfirmasi.',
        variables: [
            v('judul', 'Judul sesuai hasil ("Plotting Otomatis" atau "Pengganti Tidak Mengonfirmasi")', '*Plotting Otomatis*'),
            v('petugas', 'Petugas yang tidak mengonfirmasi', 'Olivia'),
            vCategory,
            vDate,
            v('hasil', 'Kalimat hasil: siapa penggantinya, atau perlu penyesuaian manual', 'Sistem menunjuk Amelia sebagai pengganti.'),
            vLink,
        ],
        required: ['hasil'],
        body: ['{judul} - {petugas} ({kategori}, {tanggal})', '{hasil}'].join('\n'),
    },
};

export function isTemplateKey(value: string): value is TemplateKey {
    return (TEMPLATE_KEYS as readonly string[]).includes(value);
}

const PLACEHOLDER = /\{([a-z_]+)\}/g;

// Mengganti {variabel} dengan nilainya. Variabel yang tidak dikenal dibiarkan apa adanya.
export function renderTemplate(body: string, vars: Record<string, string>): string {
    return body.replace(PLACEHOLDER, (match, name: string) => (name in vars ? vars[name] : match)).trim();
}

export function sampleVars(key: TemplateKey): Record<string, string> {
    return Object.fromEntries(TEMPLATE_DEFINITIONS[key].variables.map((item) => [item.name, item.example]));
}

// Mengembalikan pesan kesalahan, atau null bila template valid.
export function validateTemplate(key: TemplateKey, body: string): string | null {
    const definition = TEMPLATE_DEFINITIONS[key];
    if (body.trim().length === 0) return 'Isi template tidak boleh kosong.';
    if (body.length > MAX_TEMPLATE_LENGTH) {
        return `Isi template maksimal ${MAX_TEMPLATE_LENGTH} karakter.`;
    }

    const allowed = definition.variables.map((item) => item.name);
    const used = new Set([...body.matchAll(PLACEHOLDER)].map((match) => match[1]));

    const unknown = [...used].filter((name) => !allowed.includes(name));
    if (unknown.length > 0) {
        return `Variabel ${unknown.map((name) => `{${name}}`).join(', ')} tidak dikenal. Yang tersedia: ${allowed
            .map((name) => `{${name}}`)
            .join(', ')}.`;
    }

    const missing = definition.required.filter((name) => !used.has(name));
    if (missing.length > 0) {
        return `Template wajib memuat ${missing.map((name) => `{${name}}`).join(', ')}.`;
    }
    return null;
}