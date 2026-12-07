'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@/lib/apiClient';
import { authService } from '@/lib/authService';
import { CHANGE_PASSWORD_PATH, homePathByRole } from '@/lib/routes';

export function useLogin() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function submit(username: string, password: string): Promise<void> {
        setLoading(true);
        setError(null);
        try {
            const { user } = await authService.login(username, password);
            router.replace(user.mustChangePassword ? CHANGE_PASSWORD_PATH : homePathByRole[user.role]);
        } catch (caught) {
            setError(
                caught instanceof ApiError ? caught.message : 'Terjadi kesalahan. Silakan coba lagi.',
            );
            setLoading(false);
        }
    }

    return { submit, loading, error };
}