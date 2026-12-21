export interface AdminNavItem {
    label: string;
    href: string;
    // true bila halamannya belum dibuat.
    disabled?: boolean;
    // Halaman lain yang tetap menandai menu ini sebagai aktif.
    alsoActiveOn?: string[];
}

export const adminNavItems: AdminNavItem[] = [
    { label: 'Dashboard', href: '/admin/dashboard' },
    { label: 'Manajemen Jadwal', href: '/admin/jadwal', alsoActiveOn: ['/admin/petugas'] },
    { label: 'Rekap Jadwal', href: '/admin/rekap' },
    { label: 'Notifikasi', href: '/admin/notifikasi', alsoActiveOn: ['/admin/notifikasi/pengaturan'] },
];