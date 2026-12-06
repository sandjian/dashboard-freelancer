"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { differenceInCalendarDays, format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { getDateFnsLocale } from "@/lib/date-locale";
import { CalendarEvent } from "@/lib/definitions";
import { UpcomingDueItem } from "@/lib/data";
import { toggleTaskStatus } from "@/lib/actions/agenda";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, cn } from "@/lib/utils";
import { NoteDialog } from "@/components/dashboard/agenda/note-dialog";
import {
    CalendarDays,
    CalendarClock,
    ArrowRight,
    ArrowLeft,
    CreditCard,
    ExternalLink,
    Gauge,
    Mail,
    Plus,
    StickyNote,
} from "lucide-react";

function getInitials(name: string) {
    return name
        .replace(/^Resumen\s+/i, "")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase() || "AV";
}

interface OperationalFocusPanelProps {
    agendaNotes: CalendarEvent[];
    upcomingDues: UpcomingDueItem[];
    currentSpent: number;
    spendingLimit: number;
}

export function OperationalFocusPanel({
    agendaNotes,
    upcomingDues,
    currentSpent,
    spendingLimit,
}: OperationalFocusPanelProps) {
    const locale = useLocale();
    const router = useRouter();
    const t = useTranslations("Overview");
    const dateLocale = getDateFnsLocale(locale);
    const [isPending, startTransition] = useTransition();
    const [selectedDue, setSelectedDue] = useState<UpcomingDueItem | null>(null);
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);

    const handleToggleTask = (event: CalendarEvent) => {
        const nextStatus = event.status === "completed" ? "pending" : "completed";
        startTransition(async () => {
            await toggleTaskStatus(event.id, nextStatus);
            router.refresh();
        });
    };

    const safeLimit = spendingLimit > 0 ? spendingLimit : 1;
    const rawPercentage = Math.round((currentSpent / safeLimit) * 100);
    const barPercentage = Math.min(100, Math.max(0, rawPercentage));
    const isNearLimit = rawPercentage >= 85;
    const isOverLimit = rawPercentage > 100;

    return (
        <div className="space-y-6">
            {/* 0. Widget: Límite de gasto para este mes */}
            <div className="rounded-[var(--radius)] border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="p-2 rounded-xl bg-secondary/40 hover:bg-secondary/30 dark:bg-foreground/90 dark:hover:bg-foreground text-secondary-foreground dark:text-background transition-colors shrink-0">
                            <Gauge className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-foreground tracking-tight truncate">
                                {locale === "es" ? "Límite de gasto para este mes" : "Monthly spending limit"}
                            </h3>
                            <p className="text-[11px] text-muted-foreground truncate">
                                {locale === "es" ? "Consumo mensual proyectado" : "Projected monthly usage"}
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

                {/* Shimmer Progress Bar */}
                <div className="space-y-2">
                    <div
                        role="progressbar"
                        aria-valuenow={barPercentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={locale === "es" ? "Límite de gasto para este mes" : "Monthly spending limit"}
                        className="h-3 w-full rounded-full bg-[var(--cb-well)] border border-border/60 overflow-hidden p-0.5"
                    >
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${barPercentage}%` }}
                            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                            className={cn(
                                "btn-shimmer h-full rounded-full",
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
                                {locale === "es" ? "gastado" : "spent"}
                            </span>
                        </span>
                        <span className="text-muted-foreground">
                            {locale === "es" ? "de " : "of "}
                            {formatCurrency(spendingLimit)}
                        </span>
                    </div>
                </div>
            </div>

            {/* 1. Cuadrante: Notas (gestionado desde la Agenda) */}
            <div className="rounded-[var(--radius)] border border-border bg-card p-5 sm:p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-secondary/40 hover:bg-secondary/30 dark:bg-foreground/90 dark:hover:bg-foreground text-secondary-foreground dark:text-background transition-colors">
                            <StickyNote className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-foreground tracking-tight">
                                {locale === "es" ? "Notas" : "Notes"}
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                {locale === "es" ? "Recordatorios desde tu agenda" : "Reminders from your agenda"}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsNoteModalOpen(true)}
                            aria-label={locale === "es" ? "Crear nota" : "Create note"}
                            className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
                        >
                            <Plus className="w-3 h-3" />
                            <span>{locale === "es" ? "Nueva" : "New"}</span>
                        </button>
                        <Link
                            href="/dashboard/agenda"
                            className="text-xs font-semibold text-foreground hover:underline transition-all flex items-center gap-1"
                        >
                            <span>{locale === "es" ? "Agenda" : "Agenda"}</span>
                            <ArrowRight className="w-3 h-3" />
                        </Link>
                    </div>
                </div>

                {agendaNotes.length === 0 ? (
                    <button
                        type="button"
                        onClick={() => setIsNoteModalOpen(true)}
                        className="w-full block p-4 rounded-xl bg-muted/20 hover:bg-muted/35 border border-dashed border-border text-center transition-colors cursor-pointer"
                    >
                        <p className="text-xs font-medium text-foreground">
                            {locale === "es" ? "Sin notas pendientes" : "No pending notes"}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                            {locale === "es" ? "Haz clic para crear una nota rápida" : "Click to create a quick note"}
                        </p>
                    </button>
                ) : (
                    <div className="space-y-2">
                        {agendaNotes.map((note) => {
                            const isCompleted = note.status === "completed";
                            const isUrgent = note.priority === "urgent";
                            const isHigh = note.priority === "high";

                            return (
                                <div
                                    key={note.id}
                                    className={cn(
                                        "flex items-start gap-2.5 p-3 rounded-xl border transition-all group",
                                        isUrgent
                                            ? "bg-destructive/8 border-destructive/30 hover:bg-destructive/12"
                                            : isHigh || note.related_client_id
                                                ? "bg-amber-500/8 border-amber-500/25 hover:bg-amber-500/12"
                                                : "bg-muted/40 hover:bg-muted/70 border-border",
                                        isCompleted && "opacity-50 line-through bg-muted/20"
                                    )}
                                >
                                    <div
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleTask(note);
                                        }}
                                        className="mt-0.5 cursor-pointer"
                                    >
                                        <Checkbox
                                            checked={isCompleted}
                                            disabled={isPending}
                                            className="h-4 w-4 border-muted-foreground/60 data-[state=checked]:bg-foreground data-[state=checked]:border-foreground"
                                        />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-foreground truncate">
                                                {note.title}
                                            </span>
                                            {(isUrgent || isHigh) && (
                                                <Badge
                                                    variant="outline"
                                                    className={cn(
                                                        "text-[9px] px-1.5 py-0 shrink-0",
                                                        isUrgent
                                                            ? "border-destructive/40 text-destructive bg-destructive/10"
                                                            : "border-amber-500/40 text-amber-700 dark:text-amber-400 bg-amber-500/10"
                                                    )}
                                                >
                                                    {isUrgent
                                                        ? locale === "es" ? "Urgente" : "Urgent"
                                                        : locale === "es" ? "Alerta" : "Alert"}
                                                </Badge>
                                            )}
                                        </div>

                                        {note.description && (
                                            <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                                                {note.description}
                                            </p>
                                        )}
                                        {note.client_name && note.related_client_id && (
                                            <Link
                                                href={`/dashboard/finances/clients/${note.related_client_id}`}
                                                className="inline-block text-[10px] font-medium text-muted-foreground hover:text-foreground underline-offset-2 hover:underline truncate mt-1"
                                            >
                                                {note.client_name}
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* 2. Lo que se viene (Cierres, vencimientos, compromisos) */}
            <div className="relative overflow-hidden rounded-[var(--radius)] border border-border bg-card p-5 sm:p-6 shadow-sm">
                <AnimatePresence mode="wait" initial={false}>
                    {selectedDue ? (
                        <motion.div
                            key={`detail-${selectedDue.id}`}
                            initial={{ opacity: 0, y: 8, scale: 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.985 }}
                            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                            className="flex flex-col justify-between gap-4 min-h-[260px]"
                        >
                            {/* Detail Top Bar */}
                            <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
                                <button
                                    type="button"
                                    onClick={() => setSelectedDue(null)}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 hover:bg-muted px-3 py-1.5 text-xs font-semibold text-foreground transition-colors cursor-pointer"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                    <span>{locale === "es" ? "Volver" : "Back"}</span>
                                </button>

                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "text-[10px] px-2.5 py-0.5 font-semibold border",
                                        selectedDue.isOverdue
                                            ? "border-destructive/30 text-destructive bg-destructive/10"
                                            : "border-border text-muted-foreground bg-muted/40"
                                    )}
                                >
                                    {selectedDue.isOverdue
                                        ? t("statusOverdue")
                                        : selectedDue.type === "invoice"
                                            ? t("toCollect")
                                            : selectedDue.type === "card"
                                                ? t("toPay")
                                                : selectedDue.type === "card_closing"
                                                    ? (locale === "es" ? "Cierre" : "Closing")
                                                    : (locale === "es" ? "Compromiso" : "Commitment")}
                                </Badge>
                            </div>

                            {/* Identity */}
                            <div className="flex items-center gap-3">
                                <Avatar className="h-11 w-11 shrink-0 border border-[var(--cb-rim)] shadow-xs">
                                    <AvatarImage src={selectedDue.avatarUrl || undefined} alt={selectedDue.title} />
                                    <AvatarFallback className="bg-[var(--cb-pill)] text-[var(--cb-on-pill)] text-xs font-semibold">
                                        {selectedDue.type === "card" || selectedDue.type === "card_closing" ? (
                                            <CreditCard className="w-4 h-4" />
                                        ) : selectedDue.type === "commitment" && !selectedDue.avatarUrl ? (
                                            <CalendarDays className="w-4 h-4" />
                                        ) : (
                                            getInitials(selectedDue.title)
                                        )}
                                    </AvatarFallback>
                                </Avatar>

                                <div className="min-w-0 flex-1">
                                    <h4 className="text-sm font-semibold text-foreground truncate">
                                        {selectedDue.title}
                                    </h4>
                                    <p className="text-xs text-muted-foreground truncate">
                                        {selectedDue.clientBrand
                                            ? `${selectedDue.clientBrand} · ${selectedDue.subtitle}`
                                            : selectedDue.subtitle}
                                    </p>
                                </div>
                            </div>

                            {/* Amount Highlight (if financial item) */}
                            {typeof selectedDue.amount === "number" ? (
                                <div className="rounded-2xl bg-muted/40 border border-border/70 p-3.5 flex items-baseline justify-between gap-2">
                                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                                        {selectedDue.type === "invoice" ? t("toCollect") : t("toPay")}
                                    </span>
                                    <span className="text-xl font-semibold font-mono text-foreground">
                                        {formatCurrency(selectedDue.amount)}{" "}
                                        <span className="text-xs font-medium text-muted-foreground">
                                            {selectedDue.currency || "ARS"}
                                        </span>
                                    </span>
                                </div>
                            ) : selectedDue.description ? (
                                <div className="rounded-2xl bg-muted/40 border border-border/70 p-3.5">
                                    <p className="text-xs text-foreground leading-relaxed">
                                        {selectedDue.description}
                                    </p>
                                </div>
                            ) : null}

                            {/* Metadata Grid */}
                            <div className="grid grid-cols-2 gap-2.5 text-xs">
                                <div className="rounded-xl bg-muted/30 border border-border/60 p-2.5">
                                    <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                                        {selectedDue.type === "card_closing"
                                            ? (locale === "es" ? "Fecha de cierre" : "Closing date")
                                            : selectedDue.type === "commitment"
                                                ? (locale === "es" ? "Fecha y hora" : "Date & time")
                                                : (locale === "es" ? "Vencimiento" : "Due date")}
                                    </span>
                                    <span className="font-semibold text-foreground mt-0.5 block">
                                        {format(
                                            new Date(selectedDue.dueDate),
                                            selectedDue.type === "commitment" ? "dd MMM · HH:mm" : "dd MMM yyyy",
                                            { locale: dateLocale }
                                        )}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">
                                        {(() => {
                                            const diff = differenceInCalendarDays(new Date(selectedDue.dueDate), new Date());
                                            if (diff < 0) {
                                                return locale === "es"
                                                    ? `Venció hace ${Math.abs(diff)} d`
                                                    : `${Math.abs(diff)}d overdue`;
                                            }
                                            if (diff === 0) return locale === "es" ? "Es hoy" : "Today";
                                            return locale === "es" ? `En ${diff} días` : `In ${diff} days`;
                                        })()}
                                    </span>
                                </div>

                                {selectedDue.type === "invoice" ? (
                                    <div className="rounded-xl bg-muted/30 border border-border/60 p-2.5">
                                        <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                                            {locale === "es" ? "Emisión" : "Issued"}
                                        </span>
                                        <span className="font-semibold text-foreground mt-0.5 block">
                                            {selectedDue.issueDate
                                                ? format(new Date(selectedDue.issueDate), "dd MMM yyyy", { locale: dateLocale })
                                                : "—"}
                                        </span>
                                        {selectedDue.invoiceNumber && (
                                            <span className="text-[10px] text-muted-foreground font-mono">
                                                #{selectedDue.invoiceNumber}
                                            </span>
                                        )}
                                    </div>
                                ) : selectedDue.type === "card" ? (
                                    <div className="rounded-xl bg-muted/30 border border-border/60 p-2.5">
                                        <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                                            {locale === "es" ? "Resumen total" : "Statement total"}
                                        </span>
                                        <span className="font-semibold font-mono text-foreground mt-0.5 block">
                                            {formatCurrency(selectedDue.totalAmount ?? selectedDue.amount ?? 0)}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground">
                                            {locale === "es" ? "Pagado: " : "Paid: "}
                                            {formatCurrency(selectedDue.paidAmount ?? 0)}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="rounded-xl bg-muted/30 border border-border/60 p-2.5">
                                        <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                                            {locale === "es" ? "Tipo" : "Type"}
                                        </span>
                                        <span className="font-semibold text-foreground mt-0.5 block">
                                            {selectedDue.type === "card_closing"
                                                ? (locale === "es" ? "Cierre tarjeta" : "Card closing")
                                                : (locale === "es" ? "Agenda" : "Agenda")}
                                        </span>
                                        {selectedDue.cardLastFour && (
                                            <span className="text-[10px] text-muted-foreground font-mono">
                                                •••• {selectedDue.cardLastFour}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>

                            {selectedDue.clientEmail && (
                                <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
                                    <Mail className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">{selectedDue.clientEmail}</span>
                                </div>
                            )}

                            {/* Full Action */}
                            <Button asChild size="sm" className="w-full justify-center">
                                <Link href={selectedDue.detailUrl || selectedDue.targetUrl}>
                                    <span>
                                        {selectedDue.type === "invoice"
                                            ? locale === "es" ? "Ver detalle de factura" : "View invoice details"
                                            : selectedDue.type === "commitment"
                                                ? locale === "es" ? "Abrir en agenda" : "Open in agenda"
                                                : locale === "es" ? "Ir a tarjeta" : "Open card"}
                                    </span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </Link>
                            </Button>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="dues-list"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        >
                            <div className="flex justify-between items-center mb-4">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 rounded-xl bg-secondary/40 hover:bg-secondary/30 dark:bg-foreground/90 dark:hover:bg-foreground text-secondary-foreground dark:text-background transition-colors">
                                        <CalendarClock className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-semibold text-foreground tracking-tight">
                                            {locale === "es" ? "Lo que se viene" : "Coming up"}
                                        </h3>
                                        <p className="text-[11px] text-muted-foreground">
                                            {locale === "es" ? "Cierres, vencimientos y compromisos" : "Closings, dues & commitments"}
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/dashboard/agenda"
                                    className="text-xs font-semibold text-foreground hover:underline transition-all"
                                >
                                    {t("viewAllDues")}
                                </Link>
                            </div>

                            {upcomingDues.length === 0 ? (
                                <div className="p-4 rounded-xl bg-muted/20 border border-dashed border-border text-center">
                                    <p className="text-xs font-medium text-foreground">{t("noUpcomingDues")}</p>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">
                                        {t("allDuesClear")}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {upcomingDues.map((item) => {
                                        const isInvoice = item.type === "invoice";
                                        const isCard = item.type === "card" || item.type === "card_closing";

                                        const badgeLabel = item.isOverdue
                                            ? t("statusOverdue")
                                            : item.type === "invoice"
                                                ? t("toCollect")
                                                : item.type === "card"
                                                    ? t("toPay")
                                                    : item.type === "card_closing"
                                                        ? (locale === "es" ? "Cierre" : "Closing")
                                                        : (locale === "es" ? "Compromiso" : "Commitment");

                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onClick={() => setSelectedDue(item)}
                                                className="w-full text-left flex flex-col gap-1.5 p-3 rounded-xl bg-muted/40 hover:bg-muted/70 border border-border transition-all group cursor-pointer"
                                            >
                                                <div className="flex justify-between items-center gap-2">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <Avatar className="h-8 w-8 shrink-0 border border-[var(--cb-rim)]">
                                                            <AvatarImage src={item.avatarUrl || undefined} alt={item.title} />
                                                            <AvatarFallback className="bg-[var(--cb-well)] text-foreground text-[11px] font-semibold">
                                                                {isCard ? (
                                                                    <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
                                                                ) : isInvoice ? (
                                                                    getInitials(item.title)
                                                                ) : (
                                                                    <CalendarDays className="w-3.5 h-3.5 text-muted-foreground" />
                                                                )}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div className="min-w-0">
                                                            <span className="block text-xs font-semibold text-foreground truncate" title={item.title}>
                                                                {item.title}
                                                            </span>
                                                            {item.subtitle && (
                                                                <span className="block text-[10px] text-muted-foreground truncate">
                                                                    {item.subtitle}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {typeof item.amount === "number" ? (
                                                        <span className="text-xs font-semibold font-mono text-foreground shrink-0">
                                                            {formatCurrency(item.amount)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                                                            {format(new Date(item.dueDate), "dd MMM", { locale: dateLocale })}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex justify-between items-center pt-0.5 pl-10">
                                                    <Badge
                                                        variant="outline"
                                                        className={cn(
                                                            "text-[10px] px-2 py-0.2 font-normal border",
                                                            item.isOverdue
                                                                ? "border-destructive/30 text-destructive bg-destructive/10"
                                                                : "border-border text-muted-foreground bg-card"
                                                        )}
                                                    >
                                                        {badgeLabel}
                                                    </Badge>

                                                    <span className="text-[10px] font-mono text-muted-foreground">
                                                        {format(new Date(item.dueDate), item.type === "commitment" ? "dd MMM · HH:mm" : "dd MMM", { locale: dateLocale })}
                                                    </span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <NoteDialog
                open={isNoteModalOpen}
                onOpenChange={setIsNoteModalOpen}
            />
        </div>
    );
}
