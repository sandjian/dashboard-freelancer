import { requireUser } from '@/lib/auth-guard';
import { getLocale, getTranslations } from 'next-intl/server';
import {
  fetchExpenseStats,
  fetchInvoiceStats,
  fetchVendors,
  fetchExpenseCategories,
  fetchCards,
  fetchBankAccounts,
  fetchMonthlyExpenseHistory,
} from '@/lib/data';
import Search from '@/components/ui/search';
import { ExpensesTable } from '@/components/dashboard/finances/expenses/expenses-table';
import { CreateExpenseDialog } from '@/components/dashboard/finances/expenses/create-expense-dialog';
import { Suspense } from 'react';
import { ExpensesTableSkeleton, SidePanelSkeleton } from '@/components/dashboard/skeletons';
import {
  BanknoteIcon,
  RepeatIcon,
  ClockIcon,
  BarChart3,
  PiggyBank,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { ExpenseStatusButtons } from '@/components/dashboard/finances/expenses/status-filter';
import { SideInsightsPanel } from '@/components/dashboard/finances/expenses/side-panel';
import { ExpensesHistoryChart, HistoryData } from '@/components/dashboard/finances/expenses/expenses-history-chart';
import { ensureMonthlyRecurrences } from '@/lib/actions';

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams?: Promise<{
    query?: string;
    page?: string;
    categoryId?: string;
    status?: string;
    cardId?: string;
    action?: string;
    concept?: string;
    categoryName?: string;
    category_id?: string;
  }>;
}) {
  await requireUser();

  const resolvedSearchParams = await searchParams;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const query = resolvedSearchParams?.query || '';
  const currentPage = Number(resolvedSearchParams?.page) || 1;
  const categoryId = resolvedSearchParams?.categoryId || null;
  const status = resolvedSearchParams?.status || null;
  const cardId = resolvedSearchParams?.cardId || null;

  await ensureMonthlyRecurrences(year, month);

  const [
    expenseStats,
    invoiceStats,
    vendors,
    categories,
    cards,
    bankAccounts,
    historyData,
    t,
    locale,
  ] = await Promise.all([
    fetchExpenseStats(year, month),
    fetchInvoiceStats(year, month),
    fetchVendors(),
    fetchExpenseCategories(),
    fetchCards(),
    fetchBankAccounts(),
    fetchMonthlyExpenseHistory(12),
    getTranslations('Expenses'),
    getLocale(),
  ]);

  const isEs = locale === 'es';
  const totalAmount = expenseStats.totalAmount || 1;
  const recurringPercentage = Math.round((expenseStats.recurringAmount / totalAmount) * 100);

  const monthlyIncome = invoiceStats.facturadoAmount;
  const netSavings = monthlyIncome - expenseStats.totalAmount;
  const savingsRate =
    monthlyIncome > 0
      ? Math.round((netSavings / monthlyIncome) * 100)
      : 0;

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

          <CreateExpenseDialog
            vendors={vendors}
            categories={categories}
            cards={cards}
            bankAccounts={bankAccounts}
            defaultOpen={resolvedSearchParams?.action === 'create'}
            initialValues={{
              concept: resolvedSearchParams?.concept || '',
              category_id: (() => {
                if (resolvedSearchParams?.category_id) return resolvedSearchParams.category_id;
                if (resolvedSearchParams?.categoryName) {
                  const searchName = resolvedSearchParams.categoryName.toLowerCase();
                  const found =
                    categories.find((c) => c.name.toLowerCase() === searchName) ||
                    categories.find((c) => c.name.toLowerCase().includes(searchName));
                  if (found) return found.id.toString();
                }
                return undefined;
              })(),
              amount: '',
            }}
          />
        </div>

        {/* Hero Split: Larger History Chart Quadrant + 2x2 KPIs Quadrant */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-6 sm:pt-8 relative z-10 items-stretch">
          {/* Left Larger Quadrant: Historial de gastos */}
          <div className="lg:col-span-7 rounded-[20px] border border-border bg-[var(--cb-glass-2)]/70 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-secondary/40 dark:bg-foreground/90 text-secondary-foreground dark:text-background">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <h2 className="text-xs sm:text-sm font-semibold text-foreground tracking-tight">
                  {t('expenseHistoryTitle')}
                </h2>
              </div>
              <span className="text-[11px] font-medium text-muted-foreground">
                {isEs ? 'Últimos 12 meses' : 'Last 12 months'}
              </span>
            </div>

            <div className="h-[220px] sm:h-[250px] w-full">
              <ExpensesHistoryChart data={historyData as unknown as HistoryData[]} />
            </div>
          </div>

          {/* Right Quadrant: 4 KPIs (Gastos, Fijo mensual, Pendiente de pago, Tasa de ahorro) */}
          <div className="lg:col-span-5 rounded-[20px] border border-border bg-[var(--cb-glass)]/45 p-3 sm:p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 h-full">
              {/* KPI 1: Gastos */}
              <div className="rounded-[18px] p-4 bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20 shadow-sm flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium opacity-85">
                    {isEs ? 'Gastos' : 'Expenses'}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-white/15">
                    <BanknoteIcon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-semibold font-mono tracking-tight leading-none">
                    {formatCurrency(expenseStats.totalAmount)}
                  </p>
                  <p className="text-[11px] opacity-75 mt-1.5 truncate">
                    {t('personalVsBusiness', {
                      personal: formatCurrency(expenseStats.personalAmount),
                      business: formatCurrency(expenseStats.businessAmount),
                    })}
                  </p>
                </div>
              </div>

              {/* KPI 2: Fijo mensual */}
              <div className="rounded-[18px] p-4 glass-pane flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {isEs ? 'Fijo mensual' : 'Monthly fixed'}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <RepeatIcon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-semibold font-mono tracking-tight text-foreground leading-none">
                    {formatCurrency(expenseStats.recurringAmount)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    {t('fixedCostPercentage', { percentage: recurringPercentage || 0 })}
                  </p>
                </div>
              </div>

              {/* KPI 3: Pendiente de pago */}
              <div className="rounded-[18px] p-4 glass-pane flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {isEs ? 'Pendiente de pago' : 'Pending payment'}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <ClockIcon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-semibold font-mono tracking-tight text-foreground leading-none">
                    {formatCurrency(expenseStats.pendingAmount)}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    {t('pendingOutflows', { count: expenseStats.pendingCount })}
                  </p>
                </div>
              </div>

              {/* KPI 4: Tasa de ahorro */}
              <div className="rounded-[18px] p-4 glass-pane flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {isEs ? 'Tasa de ahorro' : 'Savings rate'}
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                    <PiggyBank className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-semibold font-mono tracking-tight text-foreground leading-none">
                    {savingsRate}%
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1.5 truncate">
                    {isEs
                      ? `Ahorro neto: ${formatCurrency(netSavings)}`
                      : `Net savings: ${formatCurrency(netSavings)}`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main Content Grid (3+1 Layout) */}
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
                <ExpenseStatusButtons />
              </div>
            </div>

            {/* Table Area inside Canvas */}
            <div className="min-h-[500px] flex flex-col">
              <Suspense key={query + currentPage + categoryId + status} fallback={<ExpensesTableSkeleton />}>
                <ExpensesTable
                  query={query}
                  currentPage={currentPage}
                  year={year}
                  month={month}
                  categoryId={categoryId}
                  status={status}
                  cardId={cardId}
                />
              </Suspense>
            </div>
          </div>
        </div>

        {/* Right Column: Side Insights Panel (Monthly Limit + Category Distribution) */}
        <div className="xl:col-span-1">
          <Suspense key={`exp-side-${year}-${month}`} fallback={<SidePanelSkeleton />}>
            <SideInsightsPanel year={year} month={month} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
