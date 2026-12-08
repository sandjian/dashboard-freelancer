"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { useLocale, useTranslations } from "next-intl";
import { getDateFnsLocale } from "@/lib/date-locale";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatCurrency, cn } from "@/lib/utils";
import { ArrowUpRight, ArrowDownRight, History, ArrowRight } from "lucide-react";
import { ActivityItem } from "./recent-activity";

interface ConsolidatedRecentActivityProps {
    activity: ActivityItem[];
}

export function ConsolidatedRecentActivity({ activity }: ConsolidatedRecentActivityProps) {
    const locale = useLocale();
    const dateLocale = getDateFnsLocale(locale);
    const t = useTranslations("Overview");
    const tCommon = useTranslations("Common");
    const items = activity.slice(0, 6);
    const [selectedItem, setSelectedItem] = useState<ActivityItem | null>(null);

    return (
        <div className="rounded-[var(--radius)] bg-card border border-border shadow-sm overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border bg-muted/20">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-secondary/40 hover:bg-secondary/30 dark:bg-foreground/90 dark:hover:bg-foreground text-secondary-foreground dark:text-background transition-colors">
                        <History className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-foreground tracking-tight">{t("consolidatedActivityTitle")}</h3>
                        <p className="text-xs text-muted-foreground">{t("consolidatedActivitySubtitle")}</p>
                    </div>
                </div>

                <Link
                    href="/dashboard/finances/expenses"
                    className="text-xs font-semibold text-foreground hover:underline transition-all flex items-center gap-1"
                >
                    <span>{t("viewFullHistory")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                </Link>
            </div>

            {/* Table Area */}
            {items.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                    {t("noRecentActivity")}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <Table className="min-w-[500px]">
                        <TableHeader>
                            <TableRow className="border-border hover:bg-transparent bg-muted/10">
                                <TableHead className="w-[48px]"></TableHead>
                                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("concept")}</TableHead>
                                <TableHead className="hidden sm:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("typeCategory")}</TableHead>
                                <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{tCommon("date")}</TableHead>
                                <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">{tCommon("amount")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map((item, idx) => {
                                const isInvoice = item.type === "invoice";
                                const Icon = isInvoice ? ArrowUpRight : ArrowDownRight;

                                return (
                                    <TableRow
                                        key={item.id || idx}
                                        onClick={() => setSelectedItem(item)}
                                        className="border-border hover:bg-muted/40 transition-colors cursor-pointer"
                                    >
                                        <TableCell className="py-3 pl-4">
                                            <div
                                                className={cn(
                                                    "w-7 h-7 rounded-lg flex items-center justify-center border",
                                                    isInvoice
                                                        ? "bg-foreground/5 text-foreground border-border"
                                                        : "bg-muted text-muted-foreground border-border"
                                                )}
                                            >
                                                <Icon className="w-3.5 h-3.5" />
                                            </div>
                                        </TableCell>

                                        <TableCell className="py-3 font-medium text-xs text-foreground max-w-[200px] truncate">
                                            {item.description || tCommon("withoutDescription")}
                                        </TableCell>

                                        <TableCell className="py-3 hidden sm:table-cell">
                                            <Badge
                                                variant="outline"
                                                className="text-[10px] font-normal px-2 py-0.5 border-border bg-card text-muted-foreground"
                                            >
                                                {item.category || (isInvoice ? tCommon("income") : tCommon("expense"))}
                                            </Badge>
                                        </TableCell>

                                        <TableCell className="py-3 text-xs font-mono text-muted-foreground">
                                            {format(new Date(item.date), "dd MMM yyyy", { locale: dateLocale })}
                                        </TableCell>

                                        <TableCell className="py-3 text-right font-mono text-xs font-semibold text-foreground pr-4">
                                            <span className={cn(isInvoice ? "text-foreground" : "text-muted-foreground")}>
                                                <span>{isInvoice ? "+" : "-"}</span>
                                                <span>{formatCurrency(item.amount)}</span>
                                            </span>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            <Dialog open={!!selectedItem} onOpenChange={(open) => !open && setSelectedItem(null)}>
                <DialogContent className="sm:max-w-md">
                    {selectedItem && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2 text-base">
                                    {selectedItem.type === "invoice" ? (
                                        <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                                    ) : (
                                        <ArrowDownRight className="w-4 h-4 text-rose-500" />
                                    )}
                                    <span>{selectedItem.description || tCommon("withoutDescription")}</span>
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    {selectedItem.type === "invoice"
                                        ? locale === "es" ? "Ingreso registrado" : "Recorded income"
                                        : locale === "es" ? "Egreso registrado" : "Recorded expense"}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-3 py-2 text-sm">
                                <div className="flex items-center justify-between py-2 border-b border-border/60">
                                    <span className="text-muted-foreground">{tCommon("amount")}</span>
                                    <span className="font-mono font-semibold text-base text-foreground">
                                        {selectedItem.type === "invoice" ? "+" : "-"}
                                        {formatCurrency(selectedItem.amount)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2 border-b border-border/60">
                                    <span className="text-muted-foreground">{tCommon("date")}</span>
                                    <span className="font-medium text-foreground">
                                        {format(new Date(selectedItem.date), "PPP", { locale: dateLocale })}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between py-2">
                                    <span className="text-muted-foreground">{t("typeCategory")}</span>
                                    <Badge variant="secondary" className="text-xs">
                                        {selectedItem.type === "invoice"
                                            ? locale === "es" ? "Factura / Ingreso" : "Invoice / Income"
                                            : locale === "es" ? "Gasto / Egreso" : "Expense"}
                                    </Badge>
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSelectedItem(null)}
                                >
                                    {locale === "es" ? "Cerrar" : "Close"}
                                </Button>
                                <Button asChild size="sm">
                                    <Link
                                        href={
                                            selectedItem.type === "invoice"
                                                ? "/dashboard/finances/invoices"
                                                : "/dashboard/finances/expenses"
                                        }
                                    >
                                        {locale === "es" ? "Ir a la sección" : "Go to section"}
                                    </Link>
                                </Button>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
