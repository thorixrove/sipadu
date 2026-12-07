import type { Role } from '@/types/auth';

export const LOGIN_PATH = '/login';
export const CHANGE_PASSWORD_PATH = '/ganti-password';

// Halaman utama setiap role setelah login.
export const homePathByRole: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  PETUGAS: '/petugas',
};