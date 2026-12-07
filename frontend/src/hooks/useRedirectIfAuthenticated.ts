'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { homePathByRole } from '@/lib/routes';
import { tokenStorage } from '@/lib/tokenStorage';

// Dipakai di halaman login: user yang sudah masuk langsung diarahkan ke halaman utamanya.
export function useRedirectIfAuthenticated(): void {
    const router = useRouter();

    useEffect(() => {
        const cached = tokenStorage.getUser();
        if (tokenStorage.getToken() && cached) {
            router.replace(homePathByRole[cached.role]);
        }
    }, [router]);
}