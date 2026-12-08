'use client';

import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';

interface ModalProps {
    open: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
}

// Memakai elemen <dialog> bawaan browser: fokus terkunci di dalam dan tombol Esc menutupnya.
export default function Modal({ open, title, onClose, children }: ModalProps) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            onClose={onClose}
            onClick={(event) => {
                if (event.target === ref.current) onClose();
            }}
            aria-labelledby="modal-title"
            className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-0 shadow-xl backdrop:bg-black/50"
        >
            {open && (
                <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
                    <div className="mb-4 flex items-start justify-between gap-3">
                        <h2 id="modal-title" className="text-lg font-semibold text-slate-900">
                            {title}
                        </h2>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup"
                            className="rounded p-1 text-slate-500 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <X className="size-5" aria-hidden="true" />
                        </button>
                    </div>
                    {children}
                </div>
            )}
        </dialog>
    );
}