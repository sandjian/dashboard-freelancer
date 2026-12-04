import { requireUser } from '@/lib/auth-guard';
import Link from 'next/link';
import { Suspense } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import {
  fetchGlobalInvoiceKpis,
  fetchMonthlyIncomeHistory,
  fetchBankAccounts,
} from '@/lib/data';
import Search from '@/components/ui/search';
import { Button } from '@/components/ui/button';
import { InvoicesTable } from '@/components/dashboard/finances/invoices/invoices-table';
import { InvoicesTableSkeleton, SidePanelSkeleton } from '@/components/dashboard/skeletons';
import { StatusButtons } from '@/components/dashboard/finances/invoices/status-filter';
import { InvoicesHistoryChart, type InvoiceHistoryData } from '@/components/dashboard/finances/invoices/invoices-history-chart';
import { InvoicesSidePanel } from '@/components/dashboard/finances/invoices/side-panel';
import { formatCurrency } from '@/lib/utils';
import {
  AlertOctagon,
  BarChart3,
  Clock,
  FileText,
  Plus,
  TrendingUp,
} from 'lucide-react';

export const metadata = {
  title: 'Ingresos | Dashboard',
};

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams?: Promise<{ query?: string; page?: string; status?: string }>;
}) {
  await requireUser();
  const resolvedSearchParams = await searchParams;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const query = resolvedSearchParams?.query || '';
  const currentPage = Number(resolvedSearchParams?.page) || 1;
  const status = resolvedSearchParams?.status || '';

  const [kpis, incomeHistory, bankAccounts, t, locale] = await Promise.all([
    fetchGlobalInvoiceKpis(),
    fetchMonthlyIncomeHistory(12),
    fetchBankAccounts(),
    getTranslations('Invoices'),
    getLocale(),
  ]);

  const isEs = locale === 'es';

  return (
    <div className="w-full space-y-6 sm:space-y-8 text-foreground">
      {/* 1. Unified Hero Banner (Title + Large History Chart Quadrant + 4 KPIs Quadrant) */}
      <div className="rounded-[var(--radius)] p-4 sm:p-6 md:p-8 lg:p-10 shadow-sm border border-border bg-card relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />

        {/* Banner Top Bar: Title & Primary CTA (no badge, no month selector) */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between pb-6 border-b border-border relative z-10">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-foreground font-sans">
              {t('heroTitle')}
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
              {t('heroDescription')}
            </p>
          </div>

          <Button
            asChild
            className="btn-shimmer h-10 px-5 rounded-full w-full sm:w-auto justify-center"
          >
            <Link href="/dashboard/finances/invoices/create">
              <Plus className="w-4 h-4" />
              <span>{t('newInvoice')}</span>
            </Link>
          </Button>
        </div>

        {/* Hero Split: Larger History Chart Quadrant + 2x2 KPIs Quadrant */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-6 sm:pt-8 relative z-10 items-stretch">
          {/* Left Larger Quadrant: Historial de ingresos */}
          <div className="lg:col-span-7 rounded-[20px] border border-border bg-[var(--cb-glass-2)]/70 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-secondary/40 dark:bg-foreground/90 text-secondary-foreground dark:text-background">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <h2 className="text-xs sm:text-sm font-semibold text-foreground tracking-tight">
                  {t('incomeHistoryTitle')}
                </h2>
              </div>
              <span className="text-[11px] font-medium text-muted-foreground">
                {isEs ? 'Últimos 12 meses' : 'Last 12 months'}
              </span>
            </div>

            <div className="h-[220px] sm:h-[250px] w-full">
              <InvoicesHistoryChart data={incomeHistory as unknown as InvoiceHistoryData[]} />
            </div>
          </div>

          {/* Right Quadrant: 4 KPIs (Ingresos, Por cobrar, Vencidas, Facturas emitidas) */}
          <div className="lg:col-span-5 rounded-[20px] border border-border bg-[var(--cb-glass)]/45 p-3 sm:p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 h-full">
              {/* KPI 1: Ingresos */}
              <Link
                href="/dashboard/finances/invoices?status=facturado"
                className="rounded-[18px] p-4 bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20 shadow-sm flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium opacity-85">
                    {isEs ? 'Ingresos' : 'Income'}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-white/15">
                    <TrendingUp className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-semibold font-mono tracking-tight leading-none">
                    {formatCurrency(kpis.facturadoAmount)}
                  </p>
                  <p className="text-[11px] opacity-75 mt-1.5">
                    {t('invoicesCollected', { count: kpis.facturadoCount })}
                  </p>
                </div>
              </Link>

              {/* KPI 2: Por cobrar */}
              <Link
                href="/dashboard/finances/invoices?status=pendiente"
                className="rounded-[18px] p-4 glass-pane flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {isEs ? 'Por cobrar' : 'Receivables'}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <Clock className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-semibold font-mono tracking-tight text-foreground leading-none">
                    {formatCurrency(kpis.pendienteAmount)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    {t('invoicesPending', { count: kpis.pendienteCount })}
                  </p>
                </div>
              </Link>

              {/* KPI 3: Vencidas */}
              <Link
                href="/dashboard/finances/invoices?status=vencido"
                className="rounded-[18px] p-4 glass-pane flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {isEs ? 'Vencidas' : 'Overdue'}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <AlertOctagon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-semibold font-mono tracking-tight text-foreground leading-none">
                    {formatCurrency(kpis.vencidoAmount)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    {isEs
                      ? `${kpis.vencidoCount} facturas vencidas`
                      : `${kpis.vencidoCount} overdue invoices`}
                  </p>
                </div>
              </Link>

              {/* KPI 4: Facturas emitidas */}
              <Link
                href="/dashboard/finances/invoices"
                className="rounded-[18px] p-4 glass-pane flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {isEs ? 'Facturas emitidas' : 'Issued invoices'}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <FileText className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-semibold font-mono tracking-tight text-foreground leading-none">
                    {kpis.totalCount}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    {isEs
                      ? `Total ${formatCurrency(kpis.totalAmount)}`
                      : `Total ${formatCurrency(kpis.totalAmount)}`}
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Left Column: Unified Data Canvas */}
        <div className="xl:col-span-3 space-y-6">
          <div className="rounded-[var(--radius)] bg-card border border-border shadow-sm overflow-hidden">
            {/* Integrated Header Toolbar */}
            <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 p-3.5 sm:p-5 border-b border-border bg-muted/20">
              <div className="w-full md:max-w-xs">
                <Search placeholder={t('searchPlaceholder')} />
              </div>
              <div className="w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                <StatusButtons />
              </div>
            </div>

            {/* Table Area inside Canvas */}
            <div className="min-h-[500px] flex flex-col">
              <Suspense key={query + currentPage + status} fallback={<InvoicesTableSkeleton />}>
                <InvoicesTable
                  query={query}
                  currentPage={currentPage}
                  status={status}
                  accounts={bankAccounts}
                />
              </Suspense>
            </div>
          </div>
        </div>

        {/* Right Column: Side Insights Panel (without Vencidas widget) */}
        <div className="xl:col-span-1">
          <Suspense key={`inv-side-${year}-${month}`} fallback={<SidePanelSkeleton />}>
            <InvoicesSidePanel year={year} month={month} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
