import { requireUser } from '@/lib/auth-guard';
import { fetchClientsWithStats, fetchClientsPortfolioMetrics } from '@/lib/data';
import { CreateClientModal } from '@/components/dashboard/finances/clients/create-client-modal';
import { ClientsPortfolioCharts } from '@/components/dashboard/finances/clients/clients-portfolio-charts';
import { ClientsExplorer } from '@/components/dashboard/finances/clients/clients-explorer';
import { formatCurrency } from '@/lib/utils';
import { Users, AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

export default async function ClientsPage() {
  await requireUser();
  const t = await getTranslations('Clients');

  const [clients, portfolioMetrics] = await Promise.all([
    fetchClientsWithStats(),
    fetchClientsPortfolioMetrics(),
  ]);

  return (
    <div className="w-full space-y-6 sm:space-y-8 text-foreground">
      {/* 1. Unified Hero Banner (Title + Top Clients Donut Quadrant + 4 KPIs Quadrant) */}
      <div className="rounded-[var(--radius)] p-4 sm:p-6 md:p-8 lg:p-10 shadow-sm border border-border bg-card relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />

        {/* Banner Top Bar: Title & Primary CTA (no badge) */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between pb-6 border-b border-border relative z-10">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-foreground font-sans">
              {t('title')}
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
              {t('description')}
            </p>
          </div>

          <CreateClientModal />
        </div>

        {/* Hero Split: Left Top Clients Donut + Right 4 KPIs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-6 sm:pt-8 relative z-10 items-stretch">
          {/* Left Quadrant: Clientes de mayor recaudación (Donut) */}
          <div className="lg:col-span-6">
            <ClientsPortfolioCharts metrics={portfolioMetrics} />
          </div>

          {/* Right Quadrant: 4 KPIs */}
          <div className="lg:col-span-6 rounded-[20px] border border-border bg-[var(--cb-glass)]/45 p-3 sm:p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 h-full">
              {/* KPI 1: Total Activos (Highlighted Mono Card) */}
              <div className="rounded-[18px] p-4 sm:p-5 bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20 shadow-sm flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium opacity-85">
                    {t('totalActive')}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-white/15">
                    <Users className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight leading-none">
                    {portfolioMetrics.totalClients}
                  </p>
                  <p className="text-[11px] opacity-75 mt-2">
                    {t('activeWithHistory', { count: portfolioMetrics.activeClients })}
                  </p>
                </div>
              </div>

              {/* KPI 2: Deuda Vencida */}
              <div className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t('overdueDebt')}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                    {formatCurrency(portfolioMetrics.totalOverdueAmount)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-2">
                    {t('unpaidOverdueInvoices')}
                  </p>
                </div>
              </div>

              {/* KPI 3: Por Cobrar */}
              <div className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t('receivables')}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <Clock className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                    {formatCurrency(portfolioMetrics.totalPendingAmount)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-2">
                    {t('currentPendingInvoices')}
                  </p>
                </div>
              </div>

              {/* KPI 4: Ticket Promedio */}
              <div className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t('averageTicket')}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <TrendingUp className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                    {formatCurrency(portfolioMetrics.arpu)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-2">
                    {t('averageBilledPerClient')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Listado de Clientes */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between pb-2 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{t('directoryTitle')}</h2>
            <p className="text-xs text-muted-foreground">{t('directorySubtitle')}</p>
          </div>
          <span className="text-xs font-mono text-muted-foreground">
            {clients.length} {clients.length === 1 ? t('clientCountSingular') : t('clientCountPlural')}
          </span>
        </div>

        <ClientsExplorer clients={clients} />
      </div>
    </div>
  );
}
