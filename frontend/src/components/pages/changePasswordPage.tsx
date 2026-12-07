'use client';

import Alert from '@/components/atoms/alert';
import PageLoader from '@/components/molecules/pageLoader';
import ChangePasswordForm from '@/components/organisms/changePasswordForm';
import AuthLayout from '@/components/templates/authLayout';
import { useChangePassword } from '@/hooks/useChangePassword';
import { useRequireAuth } from '@/hooks/useRequireAuth';

export default function ChangePasswordPage() {
    const { user, error: authError } = useRequireAuth({ allowMustChange: true });
    const { submit, loading, error } = useChangePassword(user?.role);

    if (authError) {
        return (
            <AuthLayout>
                <Alert>{authError}</Alert>
            </AuthLayout>
        );
    }
    if (!user) return <PageLoader />;

    return (
        <AuthLayout>
            <h2 className="mb-1 text-lg font-semibold text-slate-900">Ganti Password</h2>
            <p className="mb-5 text-sm text-slate-600">
                {user.mustChangePassword
                    ? 'Demi keamanan, ganti password awal Anda sebelum melanjutkan.'
                    : 'Masukkan password lama dan password baru Anda.'}
            </p>
            <ChangePasswordForm onSubmit={submit} loading={loading} error={error} />
        </AuthLayout>
    );
}