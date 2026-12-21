'use client';

import { RotateCcw } from 'lucide-react';
import { useRef, useState } from 'react';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import Textarea from '@/components/atoms/textarea';
import { errorMessage } from '@/lib/errorMessage';
import { renderTemplate, usedVariables } from '@/lib/renderTemplate';
import type { MessageTemplate } from '@/types/settings';

interface TemplateEditorProps {
    template: MessageTemplate;
    // Keduanya melempar error bila server menolak (pesan tampil di kartu ini).
    onSave: (key: string, body: string) => Promise<void>;
    onReset: (key: string) => Promise<void>;
}

// Satu kartu penyunting template: isi, variabel yang bisa disisipkan, dan pratinjau.
// Dipasang dengan key yang berubah saat isi tersimpan, sehingga isiannya selalu mengikuti server.
export default function TemplateEditor({ template, onSave, onReset }: TemplateEditorProps) {
    const [body, setBody] = useState(template.body);
    const [busy, setBusy] = useState<'save' | 'reset' | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const areaBox = useRef<HTMLDivElement>(null);

    const used = usedVariables(body);
    const missing = template.required.filter((name) => !used.has(name));
    const changed = body !== template.body;
    const preview = renderTemplate(
        body,
        Object.fromEntries(template.variables.map((item) => [item.name, item.example])),
    );

    // Menyisipkan {variabel} di posisi kursor.
    function insertVariable(name: string) {
        const area = areaBox.current?.querySelector('textarea');
        const token = `{${name}}`;
        if (!area) return setBody((current) => current + token);
        const start = area.selectionStart;
        const end = area.selectionEnd;
        setBody((current) => current.slice(0, start) + token + current.slice(end));
        requestAnimationFrame(() => {
            area.focus();
            area.setSelectionRange(start + token.length, start + token.length);
        });
    }

    async function run(kind: 'save' | 'reset', task: () => Promise<void>, message: string) {
        setBusy(kind);
        setError(null);
        setDone(null);
        try {
            await task();
            setDone(message);
        } catch (caught) {
            setError(errorMessage(caught));
        } finally {
            setBusy(null);
        }
    }

    return (
        <section
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
            aria-label={template.label}
        >
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h3 className="text-base font-semibold text-slate-900">{template.label}</h3>
                    <p className="text-xs text-slate-600">{template.description}</p>
                </div>
                {template.customized && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        Diubah
                    </span>
                )}
            </div>

            {error && <Alert>{error}</Alert>}
            {done && <Alert variant="success">{done}</Alert>}

            <div className="grid gap-3 lg:grid-cols-2">
                <div className="space-y-2" ref={areaBox}>
                    <Textarea
                        aria-label={`Isi template ${template.label}`}
                        rows={9}
                        value={body}
                        onChange={(event) => setBody(event.target.value)}
                        disabled={busy !== null}
                        hasError={missing.length > 0}
                        className="font-mono text-xs"
                    />
                    {missing.length > 0 && (
                        <p className="text-xs text-danger">
                            Wajib memuat {missing.map((name) => `{${name}}`).join(', ')}.
                        </p>
                    )}
                    <div className="flex flex-wrap gap-1.5" aria-label="Variabel yang bisa disisipkan">
                        {template.variables.map((item) => (
                            <button
                                key={item.name}
                                type="button"
                                title={`${item.description}. Contoh: ${item.example}`}
                                onClick={() => insertVariable(item.name)}
                                disabled={busy !== null}
                                className="rounded-full border border-slate-300 bg-slate-50 px-2.5 py-0.5 font-mono text-xs text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                {`{${item.name}}`}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-600">Pratinjau (data contoh)</p>
                    <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-emerald-50 p-3 font-sans text-sm text-slate-900">
                        {preview || '(kosong)'}
                    </pre>
                </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
                <Button
                    variant="secondary"
                    loading={busy === 'reset'}
                    disabled={busy !== null || (!template.customized && !changed)}
                    onClick={() =>
                        run(
                            'reset',
                            async () => {
                                setBody(template.defaultBody);
                                await onReset(template.key);
                            },
                            'Dikembalikan ke isi bawaan.',
                        )
                    }
                >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Pulihkan Bawaan
                </Button>
                <Button
                    loading={busy === 'save'}
                    disabled={busy !== null || !changed || missing.length > 0}
                    onClick={() => run('save', () => onSave(template.key, body), 'Template disimpan.')}
                >
                    Simpan
                </Button>
            </div>
        </section>
    );
}