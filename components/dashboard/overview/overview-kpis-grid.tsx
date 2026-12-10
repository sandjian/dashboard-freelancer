"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import {
    ArrowDownLeft,
    ArrowUpRight,
    Clock,
    CreditCard,
    Landmark,
    TrendingDown,
    TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreateExpenseDialog } from "@/components/dashboard/finances/expenses/create-expense-dialog";
import { formatCurrency, cn } from "@/lib/utils";
import type { BankAccount, Card as CardType, Category, Vendor } from "@/lib/definitions";

interface OverviewKpisGridProps {
    totalBankARS: number;
    totalBankUSD: number;
    bankAccounts: BankAccount[];
    incomeAmount: number;
    incomeCount: number;
    receivableAmount: number;
    receivableCount: number;
    expensesAmount: number;
    expensesCount: number;
    payablesAmount: number;
    payablesCount: number;
    vendors: Vendor[];
    categories: Category[];
    cards: CardType[];
}

export function OverviewKpisGrid({
    totalBankARS,
    totalBankUSD,
    bankAccounts,
    incomeAmount,
    incomeCount,
    receivableAmount,
    receivableCount,
    expensesAmount,
    expensesCount,
    payablesAmount,
    payablesCount,
    vendors,
    categories,
    cards,
}: OverviewKpisGridProps) {
    const locale = useLocale();
    const isEs = locale === "es";
    const [currency, setCurrency] = useState<"ARS" | "USD">("ARS");
    const [expenseOpen, setExpenseOpen] = useState(false);

    const activeWallets = bankAccounts.filter((acc) => acc.is_active);
    const displayBalance = currency === "USD" ? totalBankUSD : totalBankARS;

    return (
        <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left Container: Saldo Total + Ingreso/Gasto + Billeteras Activas */}
                <div className="lg:col-span-5 rounded-[20px] border border-border bg-[var(--cb-glass-2)]/70 p-4 sm:p-5 flex flex-col justify-between gap-5">
                    {/* Top: Saldo total & quick actions */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-muted-foreground">
                                {isEs ? "Saldo total" : "Total balance"}
                            </span>

                            {/* Currency Switcher Pill */}
                            <div className="inline-flex items-center rounded-full border border-border bg-[var(--cb-well)] p-0.5 text-[11px] font-semibold">
                                <button
                                    type="button"
                                    onClick={() => setCurrency("ARS")}
                                    className={cn(
                                        "rounded-full px-2.5 py-0.5 transition-all cursor-pointer",
                                        currency === "ARS"
                                            ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-xs"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    ARS
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrency("USD")}
                                    className={cn(
                                        "rounded-full px-2.5 py-0.5 transition-all cursor-pointer",
                                        currency === "USD"
                                            ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)] shadow-xs"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    USD
                                </button>
                            </div>
                        </div>

                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl sm:text-[34px] font-semibold tracking-tight font-mono text-foreground leading-none">
                                {formatCurrency(displayBalance)}
                            </span>
                            <span className="text-xs font-medium text-muted-foreground">
                                {currency}
                            </span>
                        </div>

                        {/* Action Buttons: Ingreso & Gasto */}
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                            <Button asChild className="w-full justify-center h-10">
                                <Link href="/dashboard/finances/invoices/create">
                                    <ArrowDownLeft className="w-4 h-4" />
                                    <span>{isEs ? "Ingreso" : "Income"}</span>
                                </Link>
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setExpenseOpen(true)}
                                className="w-full justify-center h-10 bg-[var(--cb-glass-3)]/70 hover:bg-[var(--cb-glass-3)]"
                            >
                                <ArrowUpRight className="w-4 h-4" />
                                <span>{isEs ? "Gasto" : "Expense"}</span>
                            </Button>
                        </div>
                    </div>

                    {/* Bottom: Billeteras activas */}
                    <div className="space-y-2.5 pt-3 border-t border-border/70">
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-foreground">
                                    {isEs ? "Billeteras" : "Wallets"}
                                </span>
                                <span className="text-muted-foreground">
                                    · {isEs ? `Total ${activeWallets.length} activas` : `${activeWallets.length} active`}
                                </span>
                            </div>
                            <Link
                                href="/dashboard/finances/banks"
                                className="text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
                            >
                                {isEs ? "Ver todas" : "View all"}
                            </Link>
                        </div>

                        {activeWallets.length === 0 ? (
                            <Link
                                href="/dashboard/finances/banks"
                                className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/20 p-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <Landmark className="w-3.5 h-3.5" />
                                <span>{isEs ? "Agregar primera billetera" : "Add first wallet"}</span>
                            </Link>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                {activeWallets.slice(0, 3).map((acc) => (
                                    <Link
                                        key={acc.id}
                                        href="/dashboard/finances/banks"
                                        className="rounded-2xl border border-border bg-card/80 hover:bg-card p-2.5 transition-all flex flex-col justify-between gap-1.5 group"
                                    >
                                        <div className="flex items-center justify-between gap-1">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                <span
                                                    className="h-2 w-2 rounded-full shrink-0"
                                                    style={{ backgroundColor: acc.color || "#10b981" }}
                                                    aria-hidden="true"
                                                />
                                                <span className="text-[11px] font-semibold text-foreground truncate">
                                                    {acc.currency}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold font-mono text-foreground truncate">
                                                {formatCurrency(acc.balance)}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                                                {acc.name}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Container: 4 KPIs (Ingresos, Por cobrar, Gastos, Por pagar) */}
                <div className="lg:col-span-7 rounded-[20px] border border-border bg-[var(--cb-glass)]/45 p-3 sm:p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 h-full">
                        {/* KPI 1: Ingresos (Highlighted Mono Card) */}
                        <Link
                            href="/dashboard/finances/invoices?status=facturado"
                            className="rounded-[18px] p-4 sm:p-5 bg-[var(--cb-pill)] text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20 shadow-sm flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium opacity-85">
                                    {isEs ? "Ingresos" : "Income"}
                                </span>
                                <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15">
                                    <TrendingUp className="w-4 h-4" />
                                </span>
                            </div>
                            <div>
                                <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight leading-none">
                                    {formatCurrency(incomeAmount)}
                                </p>
                                <p className="text-[11px] opacity-75 mt-2">
                                    {isEs
                                        ? `${incomeCount} facturas cobradas este mes`
                                        : `${incomeCount} invoices collected this month`}
                                </p>
                            </div>
                        </Link>

                        {/* KPI 2: Por cobrar */}
                        <Link
                            href="/dashboard/finances/invoices?status=pendiente"
                            className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted-foreground">
                                    {isEs ? "Por cobrar" : "Receivables"}
                                </span>
                                <span className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                                    <Clock className="w-4 h-4" />
                                </span>
                            </div>
                            <div>
                                <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                                    {formatCurrency(receivableAmount)}
                                </p>
                                <p className="text-[11px] text-muted-foreground mt-2">
                                    {isEs
                                        ? `${receivableCount} facturas pendientes`
                                        : `${receivableCount} pending invoices`}
                                </p>
                            </div>
                        </Link>

                        {/* KPI 3: Gastos */}
                        <Link
                            href="/dashboard/finances/expenses"
                            className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted-foreground">
                                    {isEs ? "Gastos" : "Expenses"}
                                </span>
                                <span className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                                    <TrendingDown className="w-4 h-4" />
                                </span>
                            </div>
                            <div>
                                <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                                    {formatCurrency(expensesAmount)}
                                </p>
                                <p className="text-[11px] text-muted-foreground mt-2">
                                    {isEs
                                        ? `${expensesCount} egresos registrados`
                                        : `${expensesCount} recorded expenses`}
                                </p>
                            </div>
                        </Link>

                        {/* KPI 4: Por pagar */}
                        <Link
                            href="/dashboard/finances/cards"
                            className="rounded-[18px] p-4 sm:p-5 glass-pane flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted-foreground">
                                    {isEs ? "Por pagar" : "Payables"}
                                </span>
                                <span className="grid h-8 w-8 place-items-center rounded-xl bg-[var(--cb-well)] text-foreground">
                                    <CreditCard className="w-4 h-4" />
                                </span>
                            </div>
                            <div>
                                <p className="text-2xl sm:text-[26px] font-semibold font-mono tracking-tight text-foreground leading-none">
                                    {formatCurrency(payablesAmount)}
                                </p>
                                <p className="text-[11px] text-muted-foreground mt-2">
                                    {isEs
                                        ? `${payablesCount} resúmenes por abonar`
                                        : `${payablesCount} statements to pay`}
                                </p>
                            </div>
                        </Link>
                    </div>
                </div>
            </div>

            <CreateExpenseDialog
                open={expenseOpen}
                onOpenChange={setExpenseOpen}
                hideTrigger
                vendors={vendors}
                categories={categories}
                cards={cards}
                bankAccounts={bankAccounts}
            />
        </>
    );
}
