'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiError } from '@/lib/apiClient';
import { authService } from '@/lib/authService';
import { CHANGE_PASSWORD_PATH, LOGIN_PATH, homePathByRole } from '@/lib/routes';
import { tokenStorage } from '@/lib/tokenStorage';
import type { AuthProfile, Role } from '@/types/auth';

interface Options {
    // Batasi halaman untuk satu role. Role lain dialihkan ke halaman utamanya.
    role?: Role;
    // true hanya untuk halaman ganti password.
    allowMustChange?: boolean;
}

interface AuthState {
    user: AuthProfile | null;
    error: string | null;
}

// Profil terakhir disimpan di memori selama tab terbuka. Halaman berikutnya langsung tampil
// tanpa layar "Memuat..." (profil tetap diperiksa ulang ke server di latar belakang).
let cached: { token: string; profile: AuthProfile } | null = null

function readCache(role: Role | undefined, allowMustChange: boolean): AuthProfile | null {
    const token = tokenStorage.getToken()
    if (!cached || !token || cached.token !== token) return null
    const { profile } = cached
    if (profile.mustChangePassword && !allowMustChange) return null
    if (role && profile.role !== role) return null
    return profile
}

// Pelindung halaman: memastikan sudah login, role sesuai, dan password awal sudah diganti.
export function useRequireAuth({ role, allowMustChange = false }: Options = {}): AuthState {
    const router = useRouter()
    const [state, setState] = useState<AuthState>(() => ({
        user: readCache(role, allowMustChange),
        error: null,
    }))

    useEffect(() => {
        let active = true

        if (!tokenStorage.getToken()) {
            router.replace(LOGIN_PATH)
            return
        }

        authService
            .getProfile()
            .then((profile) => {
                if (!active) return
                const token = tokenStorage.getToken()
                if (token) cached = { token, profile }
                if (profile.mustChangePassword && !allowMustChange) {
                    router.replace(CHANGE_PASSWORD_PATH)
                } else if (role && profile.role !== role) {
                    router.replace(homePathByRole[profile.role])
                } else {
                    setState({ user: profile, error: null })
                }
            })
            .catch((caught: unknown) => {
                if (!active) return
                const message = caught instanceof ApiError ? caught.message : 'Terjadi kesalahan.'
                setState({ user: null, error: message })
            })

        return () => {
            active = false
        }
    }, [router, role, allowMustChange])
    return state
}