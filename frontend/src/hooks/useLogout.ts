'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { authService } from '@/lib/authService';
import { LOGIN_PATH } from '@/lib/routes';

export function useLogout(): () => void {
  const router = useRouter();

  return useCallback(() => {
    authService.logout();
    router.replace(LOGIN_PATH);
  }, [router]);
}