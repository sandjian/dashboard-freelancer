"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightLeft,
  Banknote,
  Building2,
  CreditCard,
  ExternalLink,
  Home,
  Pencil,
  Target,
  Wallet,
} from "lucide-react";
import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn, formatCurrency } from "@/lib/utils";
import type { ExpenseWithVendor } from "@/lib/definitions";
import { ExpenseActions } from "./expenses-actions";

export function ExpensesTableClient({
  expenses,
  year,
  month,
}: {
  expenses: ExpenseWithVendor[];
  year: number;
  month: number;
}) {
  const t = useTranslations("Expenses");
  const locale = useLocale();
  const isEs = locale === "es";
  const [selectedExpense, setSelectedExpense] = useState<ExpenseWithVendor | null>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getMethodLabel = (method?: string | null) => {
    if (method === "credit_card") return t("methodCredit");
    if (method === "debit_card") return t("methodDebit");
    if (method === "transfer") return t("methodTransfer");
    return t("methodCash");
  };

  const getStatusMeta = (expense: ExpenseWithVendor) => {
    const expenseDate = new Date(expense.date);
    expenseDate.setHours(0, 0, 0, 0);
    const isPaid = expense.status === "paid";
    const isOverdue = !isPaid && expenseDate < today;
    const isPending = !isPaid && !isOverdue;
    return { isPaid, isOverdue, isPending };
  };

  const selectedMeta = selectedExpense ? getStatusMeta(selectedExpense) : null;
  const selectedIsSummary = selectedExpense?.id?.startsWith("card_summary_") ?? false;
  const selectedCardId = selectedIsSummary
    ? selectedExpense!.id!.replace("card_summary_", "")
    : null;

  return (
    <>
      <TableBody>
        {expenses.map((expense) => {
          const isSummary = expense.id && expense.id.startsWith("card_summary_");
          const { isPaid, isOverdue, isPending } = getStatusMeta(expense);

          return (
            <TableRow
              key={expense.id}
              onClick={() => setSelectedExpense(expense)}
              className="bg-transparent border-b border-border/20 hover:bg-muted/35 transition-colors cursor-pointer"
            >
              {/* 1. FECHA */}
              <TableCell className="py-3.5 pl-4 sm:pl-6 text-muted-foreground font-medium font-mono text-xs whitespace-nowrap">
                {new Date(expense.date).toLocaleDateString("es-AR", {
                  day: "2-digit",
                  month: "2-digit",
                })}
              </TableCell>

              {/* 2. CONCEPTO + BADGES */}
              <TableCell className="py-3.5 font-medium text-foreground">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground text-sm">
                    {expense.concept}
                  </span>

                  {expense.entity_type === "business" ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          variant="outline"
                          className="border-border text-foreground/80 bg-muted/30 p-1 font-mono flex items-center justify-center"
                        >
                          <Building2 className="w-3 h-3 text-foreground/70" />
                          <span className="sr-only">{t("businessExpense")}</span>
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="top">{t("businessExpense")}</TooltipContent>
                    </Tooltip>
                  ) : (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          variant="outline"
                          className="border-border text-muted-foreground bg-muted/20 p-1 font-mono flex items-center justify-center"
                        >
                          <Home className="w-3 h-3 text-muted-foreground" />
                          <span className="sr-only">{t("personalExpense")}</span>
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="top">{t("personalExpense")}</TooltipContent>
                    </Tooltip>
                  )}

                  {expense.template_id && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          variant="outline"
                          className="border-border text-muted-foreground bg-muted/40 p-1 shadow-none font-mono flex items-center justify-center"
                        >
                          <Target className="w-3 h-3 text-muted-foreground" />
                          <span className="sr-only">{t("fixedExpense")}</span>
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="top">{t("fixedExpense")}</TooltipContent>
                    </Tooltip>
                  )}

                  {isSummary && (
                    <Badge
                      variant="outline"
                      className="border-border text-muted-foreground bg-muted/40 text-[10px] px-1.5 py-0.5 shadow-none font-mono"
                    >
                      {t("summary")}
                    </Badge>
                  )}
                </div>
              </TableCell>

              {/* 3. CATEGORÍA */}
              <TableCell className="py-3.5 hidden sm:table-cell">
                <span className="inline-flex items-center text-xs font-mono text-muted-foreground px-2 py-0.5 rounded-md bg-muted/40 border border-border">
                  {expense.category_name}
                </span>
              </TableCell>

              {/* 4. MÉTODO DE PAGO */}
              <TableCell className="py-3.5 hidden md:table-cell text-muted-foreground text-sm">
                <div className="flex items-center gap-2">
                  {expense.payment_method === "cash" && (
                    <Wallet className="w-3.5 h-3.5 text-muted-foreground" />
                  )}
                  {expense.payment_method === "credit_card" && (
                    <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
                  )}
                  {expense.payment_method === "debit_card" && (
                    <Banknote className="w-3.5 h-3.5 text-muted-foreground" />
                  )}
                  {expense.payment_method === "transfer" && (
                    <ArrowRightLeft className="w-3.5 h-3.5 text-muted-foreground" />
                  )}

                  <span className="capitalize text-xs font-mono">
                    {getMethodLabel(expense.payment_method)}
                  </span>
                </div>
              </TableCell>

              {/* 5. ESTADO */}
              <TableCell className="py-3.5">
                <span
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 text-[11px] font-mono leading-none tracking-tight px-2.5 py-1 rounded-md border transition-colors capitalize whitespace-nowrap",
                    isPaid &&
                      "bg-neutral-100 text-neutral-900 border-neutral-300 dark:bg-white/[0.08] dark:text-zinc-100 dark:border-white/20",
                    isPending &&
                      "bg-neutral-100/80 text-neutral-600 border-neutral-300 dark:bg-zinc-900/60 dark:text-zinc-400 dark:border-zinc-800/80",
                    isOverdue &&
                      "bg-neutral-200/80 text-neutral-800 border-neutral-300 dark:bg-zinc-800/40 dark:text-zinc-300 dark:border-zinc-700"
                  )}
                >
                  <span
                    className={cn(
                      "w-1.5 h-1.5 rounded-full shrink-0",
                      isPaid && "bg-emerald-500",
                      isPending && "border border-neutral-500 bg-transparent dark:border-zinc-500",
                      isOverdue && "bg-destructive"
                    )}
                  />
                  <span className="translate-y-[-0.5px]">
                    {isPaid ? t("statusPaid") : isOverdue ? t("statusOverdue") : t("statusPending")}
                  </span>
                </span>
              </TableCell>

              {/* 6. MONTO (Crisp foreground in both light and dark mode) */}
              <TableCell className="py-3.5 pr-3 sm:pr-6 text-right font-mono tabular-nums font-semibold text-xs sm:text-sm text-foreground whitespace-nowrap">
                {formatCurrency(expense.amount)}
              </TableCell>

              {/* 7. ACCIONES */}
              <TableCell
                className="py-3.5 pr-3 sm:pr-6 text-right"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-end">
                  {!isSummary && <ExpenseActions expenseId={expense.id!} />}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>

      {/* SidePanel Sheet: Detalle de Gasto */}
      <Sheet open={!!selectedExpense} onOpenChange={(open) => !open && setSelectedExpense(null)}>
        <SheetContent
          side="right"
          className="sm:m-3 sm:h-[calc(100vh-24px)] sm:rounded-[26px] flex flex-col justify-between p-0 overflow-hidden"
        >
          {selectedExpense && selectedMeta && (
            <>
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <SheetHeader className="pb-3 border-b border-border/60 pr-8">
                  <SheetTitle className="text-base font-semibold text-foreground">
                    {isEs ? "Detalle del gasto" : "Expense details"}
                  </SheetTitle>
                </SheetHeader>

                {/* Highlight Card */}
                <div className="rounded-2xl bg-[var(--cb-well)] border border-border/70 p-5 text-center space-y-2">
                  <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-card border border-[var(--cb-rim)] shadow-xs text-foreground">
                    {selectedExpense.entity_type === "business" ? (
                      <Building2 className="w-5 h-5" />
                    ) : (
                      <Home className="w-5 h-5" />
                    )}
                  </div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {selectedExpense.vendor_name || selectedExpense.concept}
                  </p>
                  <p className="text-3xl font-semibold font-mono tracking-tight text-foreground">
                    -{formatCurrency(selectedExpense.amount)}
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        selectedMeta.isPaid
                          ? "bg-emerald-500"
                          : selectedMeta.isOverdue
                            ? "bg-destructive"
                            : "bg-amber-500"
                      )}
                    />
                    <span>
                      {selectedMeta.isPaid
                        ? t("statusPaid")
                        : selectedMeta.isOverdue
                          ? t("statusOverdue")
                          : t("statusPending")}
                    </span>
                  </div>
                </div>

                {/* Metadata Rows */}
                <div className="divide-y divide-border/60 text-xs">
                  <div className="flex items-center justify-between py-3 gap-4">
                    <span className="text-muted-foreground">{t("tableConcept")}</span>
                    <span className="font-semibold text-foreground text-right">
                      {selectedExpense.concept}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3 gap-4">
                    <span className="text-muted-foreground">{t("tableCategory")}</span>
                    <span className="font-medium text-foreground text-right">
                      {selectedExpense.category_name}
                    </span>
                  </div>
                  {selectedExpense.vendor_name && (
                    <div className="flex items-center justify-between py-3 gap-4">
                      <span className="text-muted-foreground">
                        {isEs ? "Proveedor" : "Vendor"}
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {selectedExpense.vendor_name}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between py-3 gap-4">
                    <span className="text-muted-foreground">
                      {isEs ? "Destino" : "Destination"}
                    </span>
                    <span className="font-medium text-foreground text-right">
                      {selectedExpense.entity_type === "business"
                        ? t("destinationBusiness")
                        : t("destinationPersonal")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3 gap-4">
                    <span className="text-muted-foreground">{t("tableMethod")}</span>
                    <span className="font-medium text-foreground text-right">
                      {getMethodLabel(selectedExpense.payment_method)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3 gap-4">
                    <span className="text-muted-foreground">{t("tableDate")}</span>
                    <span className="font-mono font-medium text-foreground text-right">
                      {new Date(selectedExpense.date).toLocaleDateString(
                        isEs ? "es-AR" : "en-US",
                        { day: "2-digit", month: "short", year: "numeric" }
                      )}
                    </span>
                  </div>
                  {selectedExpense.total_installments && selectedExpense.total_installments > 1 && (
                    <div className="flex items-center justify-between py-3 gap-4">
                      <span className="text-muted-foreground">
                        {isEs ? "Cuotas" : "Installments"}
                      </span>
                      <span className="font-mono font-medium text-foreground text-right">
                        {selectedExpense.current_installment || 1} / {selectedExpense.total_installments}
                      </span>
                    </div>
                  )}
                </div>

                {/* Timeline */}
                <div className="pt-2 space-y-3">
                  <p className="text-xs font-semibold text-foreground">
                    {isEs ? "Estado del movimiento" : "Timeline"}
                  </p>
                  <div className="space-y-3 pl-1">
                    <div className="flex items-start gap-3">
                      <span className="mt-1 h-2 w-2 rounded-full bg-foreground shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-foreground">
                          {isEs ? "Registrado en el sistema" : "Recorded"}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {new Date(selectedExpense.date).toLocaleDateString(
                            isEs ? "es-AR" : "en-US",
                            { day: "2-digit", month: "short", year: "numeric" }
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "mt-1 h-2 w-2 rounded-full shrink-0",
                          selectedMeta.isPaid
                            ? "bg-emerald-500"
                            : selectedMeta.isOverdue
                              ? "bg-destructive"
                              : "bg-muted-foreground/40"
                        )}
                      />
                      <div>
                        <p className="text-xs font-medium text-foreground">
                          {selectedMeta.isPaid
                            ? isEs ? "Pago confirmado" : "Payment settled"
                            : selectedMeta.isOverdue
                              ? isEs ? "Vencido pendiente de pago" : "Overdue"
                              : isEs ? "Pendiente de acreditación" : "Pending payment"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {getMethodLabel(selectedExpense.payment_method)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer CTAs */}
              <div className="border-t border-border/60 p-4 sm:p-5 bg-[var(--cb-glass)]/50 grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedExpense(null)}
                  className="w-full justify-center"
                >
                  {isEs ? "Cerrar" : "Close"}
                </Button>

                {selectedIsSummary && selectedCardId ? (
                  <Button asChild className="w-full justify-center">
                    <Link href={`/dashboard/finances/cards/${selectedCardId}?year=${year}&month=${month}`}>
                      <span>{isEs ? "Ver tarjeta" : "Open card"}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                ) : (
                  <Button asChild className="w-full justify-center">
                    <Link href={`/dashboard/finances/expenses/${selectedExpense.id}/edit`}>
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isEs ? "Editar gasto" : "Edit expense"}</span>
                    </Link>
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
