import type { AuthUser } from '@/types/auth';

const TOKEN_KEY = 'sipadu_token';
const USER_KEY = 'sipadu_user';

// Ringkasan user yang disimpan hanya untuk mengarahkan halaman (bukan sumber kebenaran).
export type CachedUser = Pick<AuthUser, 'name' | 'role'>;

function read(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

function write(key: string, value: string | null): void {
    if (typeof window === 'undefined') return;
    try {
        if (value === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, value);
    } catch {
        // Penyimpanan diblokir browser: sesi hanya berlaku selama halaman terbuka.
    }
}

export const tokenStorage = {
    getToken: (): string | null => read(TOKEN_KEY),

    getUser(): CachedUser | null {
        const raw = read(USER_KEY);
        if (!raw) return null;
        try {
            return JSON.parse(raw) as CachedUser;
        } catch {
            return null;
        }
    },

    save(token: string, user: CachedUser): void {
        write(TOKEN_KEY, token);
        write(USER_KEY, JSON.stringify({ name: user.name, role: user.role }));
    },

    clear(): void {
        write(TOKEN_KEY, null);
        write(USER_KEY, null);
    },
};