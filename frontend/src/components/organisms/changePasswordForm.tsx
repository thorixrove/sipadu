'use client';

import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import PasswordField from '@/components/molecules/passwordField';

interface ChangePasswordFormProps {
    onSubmit: (currentPassword: string, newPassword: string) => void | Promise<void>;
    loading: boolean;
    error: string | null;
}

interface FormErrors {
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
}

function validate(current: string, next: string, confirm: string): FormErrors {
    const errors: FormErrors = {};
    if (!current) errors.currentPassword = 'Password lama wajib diisi.';
    if (next.length < 8) errors.newPassword = 'Password baru minimal 8 karakter.';
    else if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) {
        errors.newPassword = 'Password baru harus mengandung huruf dan angka.';
    } else if (next === current) {
        errors.newPassword = 'Password baru tidak boleh sama dengan password lama.';
    }
    if (confirm !== next) errors.confirmPassword = 'Konfirmasi password tidak sama.';
    return errors;
}

export default function ChangePasswordForm({ onSubmit, loading, error }: ChangePasswordFormProps) {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [errors, setErrors] = useState<FormErrors>({});

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const found = validate(currentPassword, newPassword, confirmPassword);
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        void onSubmit(currentPassword, newPassword);
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <PasswordField
                id="currentPassword"
                label="Password Lama"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                error={errors.currentPassword}
                disabled={loading}
            />
            <PasswordField
                id="newPassword"
                label="Password Baru"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                error={errors.newPassword}
                disabled={loading}
            />
            <PasswordField
                id="confirmPassword"
                label="Konfirmasi Password Baru"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                error={errors.confirmPassword}
                disabled={loading}
            />
            <Button type="submit" variant="accent" fullWidth loading={loading}>
                Simpan Password
            </Button>
        </form>
    );
}