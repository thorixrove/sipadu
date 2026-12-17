'use client';

import { type FormEvent, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import FormField from '@/components/molecules/formField';
import PasswordField from '@/components/molecules/passwordField';
import { isValidEmail } from '@/lib/validateEmail';

interface LoginFormProps {
    onSubmit: (username: string, password: string) => void | Promise<void>;
    loading: boolean;
    error: string | null;
}

export default function LoginForm({ onSubmit, loading, error }: LoginFormProps) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<{ username?: string; password?: string }>({});

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const next: typeof errors = {};
        if (!username.trim()) next.username = 'Email wajib diisi.';
        else if (!isValidEmail(username))
            next.username = 'Masukkan email yang valid. Username biasa tidak dapat dipakai.'

        if (!password) next.password = 'Password wajib diisi.';
        setErrors(next);
        if (Object.keys(next).length > 0) return;
        void onSubmit(username.trim(), password);
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <FormField
                id="username"
                label="Email"
                autoComplete="username"
                autoCapitalize="none"
                type="email"
                inputMode="email"
                placeholder="nama@email.com"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                error={errors.username}
                disabled={loading}
            />
            <PasswordField
                id="password"
                label="Password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={errors.password}
                disabled={loading}
            />
            <Button type="submit" fullWidth loading={loading}>
                Masuk
            </Button>
        </form>
    );
}