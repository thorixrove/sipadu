'use client';

import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Alert from '@/components/atoms/alert';
import Button from '@/components/atoms/button';
import PageLoader from '@/components/molecules/pageLoader';
import TemplateEditor from '@/components/organisms/templateEditor';
import TimingSettingsForm from '@/components/organisms/timingSettingsForm';
import AdminLayout from '@/components/templates/adminLayout';
import { useLogout } from '@/hooks/useLogout';
import { useMessageSettings } from '@/hooks/useMessageSettings';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { settingsService } from '@/lib/settingsService';
import type { TimingSettings } from '@/types/settings';

export default function MessageSettingsPage() {
    const { user, error: authError } = useRequireAuth({ role: 'ADMIN' });
    const logout = useLogout();
    const router = useRouter();
    const settings = useMessageSettings();

    async function saveTiming(values: TimingSettings) {
        await settingsService.saveTiming(values);
        settings.reload();
    }

    async function saveTemplate(key: string, body: string) {
        await settingsService.saveTemplate(key, body);
        settings.reload();
    }

    async function resetTemplate(key: string) {
        await settingsService.resetTemplate(key);
        settings.reload();
    }

    if (authError) return <Alert>{authError}</Alert>;
    if (!user) return <PageLoader />;

    return (
        <AdminLayout userName={user.name} onLogout={logout}>
            <div className="mx-auto max-w-5xl space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-primary">Pengaturan Pesan Otomatis</h1>
                        <p className="mt-0.5 text-sm text-slate-600">
                            Atur isi pesan WhatsApp dan waktu konfirmasi. Perubahan langsung berlaku untuk
                            pesan berikutnya.
                        </p>
                    </div>
                    <Button variant="secondary" onClick={() => router.push('/admin/notifikasi')}>
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        Kembali ke Notifikasi
                    </Button>
                </div>

                {settings.error && <Alert>{settings.error}</Alert>}
                {!settings.loaded && !settings.error && (
                    <p className="py-8 text-center text-sm text-slate-600" role="status">
                        Memuat pengaturan...
                    </p>
                )}

                {settings.timing && (
                    <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm sm:p-5">
                        <h2 className="text-lg font-semibold text-slate-900">Waktu Konfirmasi</h2>
                        <TimingSettingsForm
                            key={`${settings.timing.confirmDeadlineMinutes}-${settings.timing.replacementConfirmMinutes}`}
                            timing={settings.timing}
                            onSave={saveTiming}
                        />
                    </section>
                )}

                {settings.templates.length > 0 && (
                    <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm sm:p-5">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">Template Pesan</h2>
                            <p className="text-xs text-slate-600">
                                Klik nama variabel untuk menyisipkannya. Tanda *teks* membuat huruf tebal di
                                WhatsApp.
                            </p>
                        </div>
                        {settings.templates.map((template) => (
                            <TemplateEditor
                                key={`${template.key}:${template.body}`}
                                template={template}
                                onSave={saveTemplate}
                                onReset={resetTemplate}
                            />
                        ))}
                    </section>
                )}
            </div>
        </AdminLayout>
    );
}