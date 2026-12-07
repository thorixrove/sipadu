'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import FormField, { type FormFieldProps } from './formField';

export default function PasswordField(props: Omit<FormFieldProps, 'type' | 'trailing'>) {
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOff : Eye;

    return (
        <FormField
            {...props}
            type={visible ? 'text' : 'password'}
            trailing={
                <button
                    type="button"
                    onClick={() => setVisible((current) => !current)}
                    aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
                    aria-pressed={visible}
                    className="rounded p-1.5 text-slate-500 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                    <Icon className="size-4" aria-hidden="true" />
                </button>
            }
        />
    );
}