import type { ReactNode } from 'react';
import TopBar from '@/components/organisms/topBar';

interface DashboardLayoutProps {
  title: string;
  userName: string;
  roleLabel: string;
  onLogout: () => void;
  children: ReactNode;
}

// Kerangka halaman setelah masuk sistem.
export default function DashboardLayout({
  title,
  userName,
  roleLabel,
  onLogout,
  children,
}: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-surface">
      <TopBar title={title} userName={userName} roleLabel={roleLabel} onLogout={onLogout} />
      <main className="mx-auto max-w-5xl p-4 sm:p-6">{children}</main>
    </div>
  );
}