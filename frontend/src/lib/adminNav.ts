export interface AdminNavItem {
    label: string;
    href: string;
    // true bila halamannya belum dibuat.
    disabled?: boolean;
}

export const adminNavItems: AdminNavItem[] = [
    { label: 'Dashboard', href: '/admin/dashboard' },
    { label: 'Manajemen Jadwal', href: '/admin/jadwal' },
    { label: 'Rekap Jadwal', href: '/admin/rekap' },
    { label: 'Notifikasi', href: '/admin/notifikasi' },
];