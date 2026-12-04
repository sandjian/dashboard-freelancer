import { requireUser } from '@/lib/auth-guard';
import {
    fetchBankAccounts,
    fetchBankTransfers,
} from '@/lib/data';
import { formatCurrency, cn } from '@/lib/utils';
import {
    ArrowLeftRight,
    Banknote,
    DollarSign,
    Landmark,
    LucideIcon,
    PieChart,
    Wallet,
} from 'lucide-react';
import { AccountBalanceModal } from '@/components/dashboard/finances/banks/account-balance-modal';
import { CreateAccountModal } from '@/components/dashboard/finances/banks/create-account-modal';
import { TransferModal } from '@/components/dashboard/finances/banks/transfer-modal';
import { TransfersTable } from '@/components/dashboard/finances/banks/transfers-table';
import { getLocale, getTranslations } from 'next-intl/server';

const accountTypeIcons: Record<string, LucideIcon> = {
    bank: Landmark,
    wallet: Wallet,
    cash: Banknote,
    usd_account: DollarSign,
};

export const metadata = {
    title: 'Billeteras | Dashboard',
};

export default async function BanksPage() {
    await requireUser();
    const [accounts, transfers, t, locale] = await Promise.all([
        fetchBankAccounts(),
        fetchBankTransfers(),
        getTranslations('Banks'),
        getLocale(),
    ]);

    const isEs = locale === 'es';

    const summary = accounts.reduce(
        (acc, item) => {
            if (item.currency === 'ARS') acc.totalARS += item.balance;
            if (item.currency === 'USD') acc.totalUSD += item.balance;
            return acc;
        },
        { totalARS: 0, totalUSD: 0 }
    );

    const activeAccountsCount = accounts.filter((a) => a.is_active).length;
    const usdAccountsCount = accounts.filter((a) => a.currency === 'USD').length;
    const arsAccounts = accounts.filter((a) => a.currency === 'ARS');
    const totalTransfersVolume = transfers.reduce((acc, tr) => acc + Number(tr.amount || 0), 0);

    const getAccountTypeLabel = (type: string) => {
        switch (type) {
            case 'bank':
                return t('typeTraditional');
            case 'wallet':
                return t('typeWallet');
            case 'cash':
                return t('typeCash');
            case 'usd_account':
                return t('typeUSD');
            default:
                return type;
        }
    };

    return (
        <div className="w-full space-y-6 sm:space-y-8 text-foreground">
            {/* 1. Unified Hero Banner (Title + Liquidity Breakdown Quadrant + 4 KPIs Quadrant) */}
            <div className="rounded-[var(--radius)] p-4 sm:p-6 md:p-8 lg:p-10 shadow-sm border border-border bg-card relative overflow-hidden">
                <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />

                {/* Banner Top Bar: Title & Controls (no badge) */}
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between pb-6 border-b border-border relative z-10">
                    <div className="space-y-1.5">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-foreground font-sans">
                            {t('title')}
                        </h1>
                        <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
                            {t('description')}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                        <CreateAccountModal />
                        <TransferModal accounts={accounts} />
                    </div>
                </div>

                {/* Hero Split: Left Liquidity Distribution + Right 4 KPIs */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-6 sm:pt-8 relative z-10 items-stretch">
                    {/* Left Quadrant: Distribución por billetera */}
                    <div className="lg:col-span-5 rounded-[20px] border border-border bg-[var(--cb-glass-2)]/70 p-4 sm:p-5 flex flex-col justify-between gap-4">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <div className="p-2 rounded-xl bg-secondary/40 dark:bg-foreground/90 text-secondary-foreground dark:text-background">
                                    <PieChart className="w-4 h-4" />
                                </div>
                                <div>
                                    <h2 className="text-xs sm:text-sm font-semibold text-foreground tracking-tight">
                                        {isEs ? 'Distribución de saldos' : 'Balance distribution'}
                                    </h2>
                                    <p className="text-[11px] text-muted-foreground">
                                        {isEs ? 'Participación sobre liquidez ARS' : 'Share of ARS liquidity'}
                                    </p>
                                </div>
                            </div>
                            <span className="text-[11px] font-mono text-muted-foreground">
                                {arsAccounts.length} {isEs ? 'cuentas ARS' : 'ARS accts'}
                            </span>
                        </div>

                        {arsAccounts.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                                {isEs ? 'No hay billeteras en ARS registradas aún.' : 'No ARS wallets registered yet.'}
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {arsAccounts.slice(0, 4).map((acc) => {
                                    const share =
                                        summary.totalARS > 0
                                            ? Math.max(0, Math.min(100, Math.round((acc.balance / summary.totalARS) * 100)))
                                            : 0;
                                    return (
                                        <div key={acc.id} className="space-y-1.5">
                                            <div className="flex items-center justify-between text-xs">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span
                                                        className="h-2 w-2 rounded-full shrink-0"
                                                        style={{ backgroundColor: acc.color || '#10b981' }}
                                                    />
                                                    <span className="font-medium text-foreground truncate">
                                                        {acc.name}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                                                    <span className="font-semibold text-foreground">
                                                        {formatCurrency(acc.balance)}
                                                    </span>
                                                    <span className="text-muted-foreground w-8 text-right">
                                                        {share}%
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="h-2 w-full rounded-full bg-[var(--cb-well)] overflow-hidden">
                                                <div
                                                    style={{ width: `${share}%` }}
                                                    className="btn-shimmer h-full rounded-full bg-[var(--cb-pill)] dark:bg-white/75"
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Right Quadrant: 4 KPIs (Liquidez ARS, Reserva USD, Billeteras activas, Transferencias) */}
                    <div className="lg:col-span-7 rounded-[20px] border border-border bg-[var(--cb-glass)]/45 p-3 sm:p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 h-full">
                            {/* KPI 1: Liquidez Total (ARS) */}
                            <div className="rounded-[18px] p-4 sm:p-5 bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20 shadow-sm flex flex-col justify-between gap-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium opacity-85">
                                        {t('totalLiquidityARS')}
                                    </span>
                                    <span className="grid h-7 w-7 place-items-center rounded-xl bg-white/15">
                                        <Banknote className="w-3.5 h-3.5" />
                                    </span>
                                </div>
                                <div>
                                    <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight leading-none">
                                        {formatCurrency(summary.totalARS)}
                                    </p>
                                    <p className="text-[11px] opacity-75 mt-2">
                                        {t('liquiditySubtitleARS')}
                                    </p>
                                </div>
                            </div>

                            {/* KPI 2: Reserva Total (USD) */}
                            <div className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground">
                                        {t('totalReserveUSD')}
                                    </span>
                                    <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                                        <DollarSign className="w-3.5 h-3.5" />
                                    </span>
                                </div>
                                <div>
                                    <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                                        US$ {summary.totalUSD.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-2">
                                        {usdAccountsCount > 0 ? t('accountsInUSD', { count: usdAccountsCount }) : t('intlSavings')}
                                    </p>
                                </div>
                            </div>

                            {/* KPI 3: Billeteras Activas */}
                            <div className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground">
                                        {isEs ? 'Billeteras activas' : 'Active wallets'}
                                    </span>
                                    <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                                        <Wallet className="w-3.5 h-3.5" />
                                    </span>
                                </div>
                                <div>
                                    <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                                        {activeAccountsCount}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-2">
                                        {t('accountsRegistered', { count: accounts.length })}
                                    </p>
                                </div>
                            </div>

                            {/* KPI 4: Transferencias */}
                            <div className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-3">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-muted-foreground">
                                        {isEs ? 'Transferencias' : 'Transfers'}
                                    </span>
                                    <span className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                                        <ArrowLeftRight className="w-3.5 h-3.5" />
                                    </span>
                                </div>
                                <div>
                                    <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                                        {transfers.length}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-2 truncate">
                                        {isEs
                                            ? `Volumen movido: ${formatCurrency(totalTransfersVolume)}`
                                            : `Total moved: ${formatCurrency(totalTransfersVolume)}`}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. Grid de Billeteras Registradas */}
            <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                    <div>
                        <h2 className="text-lg font-semibold text-foreground">{t('registeredAccounts')}</h2>
                        <p className="text-xs text-muted-foreground">{t('registeredAccountsSubtitle')}</p>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                        {accounts.length} {accounts.length === 1 ? t('accountCountSingular') : t('accountCountPlural')}
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                    {accounts.map((acc) => {
                        const Icon = accountTypeIcons[acc.account_type] || Landmark;
                        const label = getAccountTypeLabel(acc.account_type);

                        return (
                            <div
                                key={acc.id}
                                className="group relative overflow-hidden rounded-[var(--radius)] p-5 sm:p-6 transition-all duration-300 flex flex-col justify-between bg-card border border-border shadow-sm hover:shadow-md"
                            >
                                <div className="relative z-10">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded-xl flex items-center justify-center border border-border bg-[var(--cb-well)] text-foreground shadow-2xs shrink-0 transition-transform duration-200 group-hover:scale-105">
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="font-semibold text-sm tracking-tight text-foreground truncate">
                                                    {acc.name}
                                                </h3>
                                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                                    {label}
                                                </p>
                                            </div>
                                        </div>

                                        <AccountBalanceModal account={acc} />
                                    </div>

                                    {/* Balance Well */}
                                    <div className="my-4 p-4 rounded-2xl bg-[var(--cb-well)] border border-border/70 flex items-center justify-between">
                                        <div>
                                            <span className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground block">
                                                {t('reconciledBalance')}
                                            </span>
                                            <span className="text-lg sm:text-xl font-semibold font-mono text-foreground mt-1 block">
                                                {acc.currency === 'USD'
                                                    ? `US$ ${acc.balance.toLocaleString('es-AR', { minimumFractionDigits: 2 })}`
                                                    : formatCurrency(acc.balance)}
                                            </span>
                                        </div>

                                        <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-card border border-border text-foreground">
                                            {acc.currency}
                                        </span>
                                    </div>
                                </div>

                                <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground relative z-10">
                                    <span className="flex items-center gap-1.5">
                                        <span
                                            className={cn(
                                                'w-2 h-2 rounded-full',
                                                acc.is_active ? 'bg-emerald-500' : 'bg-zinc-400'
                                            )}
                                        />
                                        <span>{acc.is_active ? t('activeForReceiving') : t('inactive')}</span>
                                    </span>

                                    <span className="text-[11px] font-mono text-muted-foreground/80">
                                        {acc.currency === 'USD' ? t('foreignCurrency') : t('localCurrency')}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* 3. Historial de Transferencias */}
            <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                    <div>
                        <h2 className="text-lg font-semibold text-foreground">{t('movementsTitle')}</h2>
                        <p className="text-xs text-muted-foreground">{t('movementsSubtitle')}</p>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                        {transfers.length} {transfers.length === 1 ? t('movementCountSingular') : t('movementCountPlural')}
                    </span>
                </div>

                <TransfersTable transfers={transfers} />
            </div>
        </div>
    );
}
