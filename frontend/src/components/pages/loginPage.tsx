'use client';

import LoginForm from '@/components/organisms/loginForm';
import AuthLayout from '@/components/templates/authLayout';
import { useLogin } from '@/hooks/useLogin';
import { useRedirectIfAuthenticated } from '@/hooks/useRedirectIfAuthenticated';

export default function LoginPage() {
    const { submit, loading, error } = useLogin();
    useRedirectIfAuthenticated();

    return (
        <AuthLayout title="Selamat Datang" subtitle="Masuk dengan email dan password Anda.">
            <LoginForm onSubmit={submit} loading={loading} error={error} />
        </AuthLayout>
    );
}