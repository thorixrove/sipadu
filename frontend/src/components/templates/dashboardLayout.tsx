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
    <div data-layout="dashboard" className="min-h-screen bg-linear-to-br from-sky-100 via-slate-50 to-blue-200">
      <TopBar title={title} userName={userName} roleLabel={roleLabel} onLogout={onLogout} />
      <main className="mx-auto max-w-[96rem] p-4 sm:p-6 lg:px-8">{children}</main>
    </div>
  );
}