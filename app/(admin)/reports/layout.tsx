import Link from 'next/link';
import { ReportTabs } from '@/components/reports/report-tabs';

export const metadata = {
  title: 'Reports · ARLQ',
  description: 'Multi-dimensional analytical reports covering sales, inventory valuation, movement, low stock, balances, and profit margins.',
};

export default function ReportsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="w-full">
      {/* Top Header & Breadcrumbs */}
      <div className="pb-6 mb-4 border-b border-border no-print">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-text-muted mb-1.5">
          <Link href="/dashboard" className="hover:text-primary transition-colors">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-text-primary font-semibold">Reports</span>
        </nav>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-text-primary">
          Reports
        </h1>
      </div>

      {/* Persistent Tabs Navigation */}
      <ReportTabs />

      {/* Active Tab Page Content */}
      {children}
    </div>
  );
}
