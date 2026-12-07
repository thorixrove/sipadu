'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@/lib/apiClient';
import { authService } from '@/lib/authService';
import { homePathByRole } from '@/lib/routes';
import type { Role } from '@/types/auth';

export function useChangePassword(role: Role | undefined) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function submit(currentPassword: string, newPassword: string): Promise<void> {
        setLoading(true);
        setError(null);
        try {
            await authService.changePassword(currentPassword, newPassword);
            router.replace(role ? homePathByRole[role] : '/');
        } catch (caught) {
            setError(
                caught instanceof ApiError ? caught.message : 'Terjadi kesalahan. Silakan coba lagi.',
            );
            setLoading(false);
        }
    }

    return { submit, loading, error };
}