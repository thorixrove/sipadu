'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import PageLoader from '@/components/molecules/pageLoader';
import { LOGIN_PATH, homePathByRole } from '@/lib/routes';
import { tokenStorage } from '@/lib/tokenStorage';

// Halaman "/": hanya mengarahkan ke login atau halaman utama sesuai role.
export default function HomePage() {
    const router = useRouter();

    useEffect(() => {
        const cached = tokenStorage.getUser();
        router.replace(tokenStorage.getToken() && cached ? homePathByRole[cached.role] : LOGIN_PATH);
    }, [router]);

    return <PageLoader />;
}