"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { MessageCircle, Pencil } from "lucide-react";
import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn, formatCurrency } from "@/lib/utils";
import type { BankAccount, InvoiceWithClient } from "@/lib/definitions";
import { InvoiceActions } from "./invoice-action";
import { CollectInvoiceModal } from "./collect-invoice-modal";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function InvoicesTableClient({
  invoices,
  bankAccounts,
}: {
  invoices: InvoiceWithClient[];
  bankAccounts: BankAccount[];
}) {
  const t = useTranslations("Invoices");
  const locale = useLocale();
  const isEs = locale === "es";
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceWithClient | null>(null);

  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString(isEs ? "es-AR" : "en-US", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  const formatTime = (date: Date) =>
    new Date(date).toLocaleTimeString(isEs ? "es-AR" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const getStatusMeta = (invoice: InvoiceWithClient) => {
    const statusLower = invoice.status?.toLowerCase() || "";
    const isPaid = ["facturado", "paid", "cobrado"].includes(statusLower);
    const isPending = ["pendiente", "pending"].includes(statusLower);
    const isOverdue = ["vencido", "overdue"].includes(statusLower);
    return { isPaid, isPending, isOverdue };
  };

  const selectedMeta = selectedInvoice ? getStatusMeta(selectedInvoice) : null;

  return (
    <>
      <TableBody>
        {invoices.map((invoice) => {
          const { isPaid, isPending, isOverdue } = getStatusMeta(invoice);

          return (
            <TableRow
              key={invoice.id}
              onClick={() => setSelectedInvoice(invoice)}
              className="bg-transparent border-b border-border/20 hover:bg-muted/35 transition-colors cursor-pointer"
            >
              {/* Cliente */}
              <TableCell className="py-3.5 pl-4 sm:pl-6">
                <div className="group flex items-center gap-3">
                  <div className="hidden sm:block">
                    <Avatar className="h-8 w-8 border border-border/50 shadow-xs">
                      <AvatarImage src={invoice.image_url || ""} alt={invoice.name} />
                      <AvatarFallback className="bg-secondary/40 dark:bg-foreground/90 text-foreground dark:text-background text-xs font-semibold font-mono">
                        {getInitials(invoice.name)}
                      </AvatarFallback>
                    </Avatar>
                  </div>

                  <div className="max-w-[130px] xs:max-w-[180px] sm:max-w-none">
                    {invoice.client_id ? (
                      <Link
                        href={`/dashboard/finances/clients/${invoice.client_id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="block font-medium text-foreground text-sm hover:underline underline-offset-4 decoration-foreground/60 truncate"
                      >
                        {invoice.name}
                      </Link>
                    ) : (
                      <div className="font-medium text-foreground text-sm group-hover:underline underline-offset-4 decoration-foreground/40 truncate">
                        {invoice.name}
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground truncate">
                      {invoice.email}
                    </div>
                  </div>
                </div>
              </TableCell>

              {/* Emisión */}
              <TableCell className="py-3.5 hidden sm:table-cell">
                <div className="text-xs font-medium text-foreground">
                  {formatDate(invoice.issue_date)}
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">
                  {formatTime(invoice.issue_date)}
                </div>
              </TableCell>

              {/* Vencimiento */}
              <TableCell className="py-3.5 hidden md:table-cell">
                <div className="text-xs font-medium text-foreground">
                  {formatDate(invoice.due_date)}
                </div>
                <div className="text-[11px] text-muted-foreground font-mono">
                  {formatTime(invoice.due_date)}
                </div>
              </TableCell>

              {/* Estado */}
              <TableCell className="py-3.5">
                <div className="flex items-center gap-2">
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

                  {!isPaid && (
                    <div
                      className="hidden sm:block"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CollectInvoiceModal
                        invoiceId={invoice.id}
                        clientName={invoice.name}
                        amount={invoice.amount}
                        currency={
                          ((invoice.currency || "ARS").toUpperCase() === "USD"
                            ? "USD"
                            : "ARS") as "ARS" | "USD"
                        }
                        accounts={bankAccounts}
                      />
                    </div>
                  )}
                </div>
              </TableCell>

              {/* Monto (Crisp foreground in both light & dark mode) */}
              <TableCell className="py-3.5 pr-3 sm:pr-6 text-right font-mono tabular-nums font-semibold text-xs sm:text-sm text-foreground whitespace-nowrap">
                {formatCurrency(invoice.amount)}
              </TableCell>

              {/* Acciones */}
              <TableCell
                className="py-3.5 pr-3 sm:pr-6 text-right"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-end">
                  <InvoiceActions invoiceId={invoice.id} />
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>

      {/* SidePanel Sheet: Detalle de Factura */}
      <Sheet open={!!selectedInvoice} onOpenChange={(open) => !open && setSelectedInvoice(null)}>
        <SheetContent
          side="right"
          className="sm:m-3 sm:h-[calc(100vh-24px)] sm:rounded-[26px] flex flex-col justify-between p-0 overflow-hidden"
        >
          {selectedInvoice && selectedMeta && (
            <>
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <SheetHeader className="pb-3 border-b border-border/60 pr-8">
                  <SheetTitle className="text-base font-semibold text-foreground">
                    {isEs ? "Detalle de factura" : "Invoice details"}
                  </SheetTitle>
                </SheetHeader>

                {/* Highlight Card */}
                <div className="rounded-2xl bg-[var(--cb-well)] border border-border/70 p-5 text-center space-y-2">
                  <Avatar className="mx-auto h-12 w-12 border border-[var(--cb-rim)] shadow-xs">
                    <AvatarImage src={selectedInvoice.image_url || ""} alt={selectedInvoice.name} />
                    <AvatarFallback className="bg-[var(--cb-pill)] text-[var(--cb-on-pill)] text-sm font-semibold">
                      {getInitials(selectedInvoice.name)}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-xs font-medium text-muted-foreground">
                    {selectedInvoice.name}
                  </p>
                  <p className="text-3xl font-semibold font-mono tracking-tight text-foreground">
                    +{formatCurrency(selectedInvoice.amount)}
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
                    <span className="text-muted-foreground">{t("tableClient")}</span>
                    <span className="font-semibold text-foreground text-right">
                      {selectedInvoice.name}
                    </span>
                  </div>
                  {selectedInvoice.email && (
                    <div className="flex items-center justify-between py-3 gap-4">
                      <span className="text-muted-foreground">Email</span>
                      <span className="font-medium text-foreground text-right truncate max-w-[210px]">
                        {selectedInvoice.email}
                      </span>
                    </div>
                  )}
                  {selectedInvoice.brand && (
                    <div className="flex items-center justify-between py-3 gap-4">
                      <span className="text-muted-foreground">
                        {isEs ? "Empresa / Marca" : "Brand"}
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {selectedInvoice.brand}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between py-3 gap-4">
                    <span className="text-muted-foreground">{t("tableIssue")}</span>
                    <span className="font-mono font-medium text-foreground text-right">
                      {formatDate(selectedInvoice.issue_date)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3 gap-4">
                    <span className="text-muted-foreground">{t("tableDue")}</span>
                    <span className="font-mono font-medium text-foreground text-right">
                      {formatDate(selectedInvoice.due_date)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-3 gap-4">
                    <span className="text-muted-foreground">
                      {isEs ? "Moneda" : "Currency"}
                    </span>
                    <span className="font-mono font-medium text-foreground text-right">
                      {selectedInvoice.currency || "ARS"}
                    </span>
                  </div>
                </div>

                {/* Timeline */}
                <div className="pt-2 space-y-3">
                  <p className="text-xs font-semibold text-foreground">
                    {isEs ? "Estado de la factura" : "Timeline"}
                  </p>
                  <div className="space-y-3 pl-1">
                    <div className="flex items-start gap-3">
                      <span className="mt-1 h-2 w-2 rounded-full bg-foreground shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-foreground">
                          {isEs ? "Factura emitida" : "Invoice issued"}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {formatDate(selectedInvoice.issue_date)}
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
                            ? isEs ? "Cobro acreditado" : "Payment collected"
                            : selectedMeta.isOverdue
                              ? isEs ? "Vencida pendiente de cobro" : "Overdue payment"
                              : isEs ? "Pendiente de cobro" : "Awaiting payment"}
                        </p>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {isEs ? "Vence: " : "Due: "}
                          {formatDate(selectedInvoice.due_date)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer CTAs */}
              <div className="border-t border-border/60 p-4 sm:p-5 bg-[var(--cb-glass)]/50 grid grid-cols-2 gap-2.5">
                <Button asChild variant="outline" className="w-full justify-center">
                  <Link href={`/dashboard/finances/invoices/${selectedInvoice.id}/edit`}>
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{isEs ? "Editar" : "Edit"}</span>
                  </Link>
                </Button>

                <Button asChild className="w-full justify-center bg-[#25D366] hover:bg-[#1ebe5d] text-white">
                  <a
                    href={(() => {
                      const cleanPhone = (selectedInvoice.phone || "").replace(/\D/g, "");
                      const amountStr = formatCurrency(selectedInvoice.amount);
                      const origin = typeof window !== "undefined" ? window.location.origin : "";
                      const publicUrl = selectedInvoice.public_token && origin
                        ? `${origin}/${locale}/invoice/${encodeURIComponent(selectedInvoice.public_token)}`
                        : "";
                      const msg = isEs
                        ? `Hola ${selectedInvoice.name}, te comparto el detalle de tu factura por ${amountStr}.${publicUrl ? `\n\nPodés verla o descargarla acá: ${publicUrl}` : ""} ¡Muchas gracias!`
                        : `Hi ${selectedInvoice.name}, here are the details for your invoice of ${amountStr}.${publicUrl ? `\n\nYou can view or download it here: ${publicUrl}` : ""} Thank you!`;
                      return cleanPhone
                        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
                        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                    })()}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{isEs ? "Enviar por WhatsApp" : "Send via WhatsApp"}</span>
                  </a>
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
