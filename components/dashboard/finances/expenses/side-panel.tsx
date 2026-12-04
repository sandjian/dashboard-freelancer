import {
    fetchExpenseCategoryStats,
    fetchExpenseStats,
    fetchDashboardData,
    fetchUserSettings,
} from "@/lib/data";
import { formatCurrency, cn } from "@/lib/utils";
import { Gauge, PieChart } from "lucide-react";
import { ExpensesCategoryChart } from "./expenses-category-chart";
import { getLocale, getTranslations } from "next-intl/server";

export async function SideInsightsPanel({ year, month }: { year: number; month: number }) {
    const [categoryStats, expenseStats, dashboardData, userSettings, t, locale] = await Promise.all([
        fetchExpenseCategoryStats(year, month),
        fetchExpenseStats(year, month),
        fetchDashboardData(),
        fetchUserSettings(),
        getTranslations('Expenses'),
        getLocale(),
    ]);

    const isEs = locale === 'es';
    const currentSpent = expenseStats.totalAmount;
    const configuredLimit = userSettings?.monthly_spending_limit ?? 0;
    const spendingLimit =
        configuredLimit > 0
            ? configuredLimit
            : dashboardData.metrics.burnRate > 0
                ? dashboardData.metrics.burnRate
                : Math.max(500000, currentSpent * 1.35);

    const safeLimit = spendingLimit > 0 ? spendingLimit : 1;
    const rawPercentage = Math.round((currentSpent / safeLimit) * 100);
    const barPercentage = Math.min(100, Math.max(0, rawPercentage));
    const isNearLimit = rawPercentage >= 85;
    const isOverLimit = rawPercentage > 100;

    return (
        <div className="space-y-6">
            {/* 1. Límite de gasto mensual */}
            <div className="rounded-[var(--radius)] border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="p-2 rounded-xl bg-secondary/40 hover:bg-secondary/30 dark:bg-foreground/90 dark:hover:bg-foreground text-secondary-foreground dark:text-background transition-colors shrink-0">
                            <Gauge className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-foreground tracking-tight truncate">
                                {isEs ? "Límite de gasto mensual" : "Monthly spending limit"}
                            </h3>
                            <p className="text-[11px] text-muted-foreground truncate">
                                {isEs ? "Control presupuestario" : "Budget control"}
                            </p>
                        </div>
                    </div>

                    <span
                        className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold font-mono shrink-0 border",
                            isOverLimit
                                ? "bg-destructive/12 text-destructive border-destructive/30"
                                : isNearLimit
                                    ? "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/30"
                                    : "bg-[var(--cb-well)] text-foreground border-border"
                        )}
                    >
                        {rawPercentage}%
                    </span>
                </div>

                <div className="space-y-2">
                    <div
                        role="progressbar"
                        aria-valuenow={barPercentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={isEs ? "Límite de gasto mensual" : "Monthly spending limit"}
                        className="h-3 w-full rounded-full bg-[var(--cb-well)] border border-border/60 overflow-hidden p-0.5"
                    >
                        <div
                            style={{ width: `${barPercentage}%` }}
                            className={cn(
                                "btn-shimmer h-full rounded-full transition-all duration-700",
                                isOverLimit
                                    ? "bg-destructive dark:bg-destructive/85"
                                    : "bg-[var(--cb-pill)] dark:bg-white/75"
                            )}
                        />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="font-semibold text-foreground">
                            {formatCurrency(currentSpent)}{" "}
                            <span className="font-sans font-normal text-muted-foreground">
                                {isEs ? "gastado" : "spent"}
                            </span>
                        </span>
                        <span className="text-muted-foreground">
                            {isEs ? "de " : "of "}
                            {formatCurrency(spendingLimit)}
                        </span>
                    </div>
                </div>
            </div>

            {/* 2. Category Distribution Chart */}
            <div className="rounded-[var(--radius)] border border-border bg-card p-5 sm:p-6 h-[360px] flex flex-col shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 rounded-xl bg-secondary/40 hover:bg-secondary/30 dark:bg-foreground/90 dark:hover:bg-foreground text-secondary-foreground dark:text-background transition-colors">
                        <PieChart className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-foreground tracking-tight">{t('distributionTitle')}</h3>
                </div>
                <div className="flex-1 min-h-0">
                    <ExpensesCategoryChart data={categoryStats} />
                </div>
            </div>
        </div>
    );
}
