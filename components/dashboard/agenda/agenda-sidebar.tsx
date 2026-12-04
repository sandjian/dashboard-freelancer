"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { format, isSameDay, startOfDay } from "date-fns";
import { useLocale, useTranslations } from "next-intl";
import { getDateFnsLocale } from "@/lib/date-locale";
import { CalendarEvent, Client } from "@/lib/definitions";
import { toggleTaskStatus } from "@/lib/actions/agenda";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  BellRing,
  Calendar as CalendarIcon,
  CalendarClock,
  CalendarDays,
  Clock,
  ExternalLink,
  Plus,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { NoteDialog } from "./note-dialog";

interface AgendaSidebarProps {
  events: CalendarEvent[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onNewEvent: (initialDate?: Date) => void;
  onEditEvent: (event: CalendarEvent) => void;
  clients?: Client[];
}

export function AgendaSidebar({
  events,
  selectedDate,
  onSelectDate,
  onNewEvent,
  onEditEvent,
  clients = [],
}: AgendaSidebarProps) {
  const t = useTranslations("Agenda");
  const locale = useLocale();
  const isEs = locale === "es";
  const dateLocale = getDateFnsLocale(locale);
  const [isPending, startTransition] = useTransition();
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const [noteToEdit, setNoteToEdit] = useState<CalendarEvent | null>(null);

  const todayStart = startOfDay(new Date());

  // 1. Calendar events ONLY (meetings & tasks)
  const calendarOnlyEvents = events.filter((e) => e.type !== "reminder");

  // Upcoming events from today onward
  const upcomingEvents = calendarOnlyEvents
    .filter((e) => new Date(e.start_time) >= todayStart && e.status === "pending")
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
    .slice(0, 6);

  // Events on the selected day
  const dayEvents = calendarOnlyEvents.filter((e) =>
    isSameDay(new Date(e.start_time), selectedDate)
  );

  // 2. Notes & Client Alerts (type === "reminder")
  const notesAndAlerts = events
    .filter((e) => e.type === "reminder" && e.status === "pending")
    .sort((a, b) => {
      const rank = { urgent: 0, high: 1, medium: 2, low: 3 };
      const ra = rank[a.priority || "medium"] ?? 2;
      const rb = rank[b.priority || "medium"] ?? 2;
      if (ra !== rb) return ra - rb;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const handleToggle = (event: CalendarEvent) => {
    const nextStatus = event.status === "completed" ? "pending" : "completed";
    startTransition(async () => {
      await toggleTaskStatus(event.id, nextStatus);
    });
  };

  return (
    <aside className="space-y-6">
      {/* 1. Widget: Notas y Alertas de Clientes */}
      <div className="rounded-[var(--radius)] border border-border bg-card p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-secondary/40 dark:bg-foreground/90 text-secondary-foreground dark:text-background">
              <BellRing className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight">
                {isEs ? "Notas y Alertas" : "Notes & Alerts"}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {isEs ? "Recordatorios vinculados a clientes" : "Client-linked reminders"}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            onClick={() => {
              setNoteToEdit(null);
              setNoteDialogOpen(true);
            }}
            className="h-8 px-3 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isEs ? "Nota" : "Note"}</span>
          </Button>
        </div>

        {notesAndAlerts.length === 0 ? (
          <div className="py-5 px-4 text-center rounded-2xl border border-dashed border-border bg-muted/20">
            <p className="text-xs font-medium text-foreground">
              {isEs ? "Sin notas ni alertas activas" : "No active notes or alerts"}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {isEs
                ? "Crea una nota para avisos rápidos de clientes."
                : "Create a note for quick client alerts."}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notesAndAlerts.map((note) => {
              const isAlert = note.priority === "urgent" || note.priority === "high" || !!note.related_client_id;

              return (
                <div
                  key={note.id}
                  onClick={() => {
                    setNoteToEdit(note);
                    setNoteDialogOpen(true);
                  }}
                  className={cn(
                    "p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5",
                    note.priority === "urgent"
                      ? "bg-destructive/8 border-destructive/30 hover:bg-destructive/12"
                      : isAlert
                        ? "bg-amber-500/8 border-amber-500/25 hover:bg-amber-500/12"
                        : "bg-muted/40 border-border hover:bg-muted/70"
                  )}
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(note);
                    }}
                    className="mt-0.5 cursor-pointer"
                  >
                    <Checkbox
                      checked={note.status === "completed"}
                      disabled={isPending}
                      className="h-4 w-4 border-muted-foreground/60 data-[state=checked]:bg-foreground"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground leading-snug">
                        {note.title}
                      </p>
                      {(note.priority === "urgent" || note.priority === "high") && (
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[9px] px-1.5 py-0 shrink-0",
                            note.priority === "urgent"
                              ? "border-destructive/40 text-destructive bg-destructive/10"
                              : "border-amber-500/40 text-amber-700 dark:text-amber-400 bg-amber-500/10"
                          )}
                        >
                          {note.priority === "urgent"
                            ? isEs ? "Urgente" : "Urgent"
                            : isEs ? "Alerta" : "Alert"}
                        </Badge>
                      )}
                    </div>

                    {note.description && (
                      <p className="text-[11px] text-muted-foreground line-clamp-2">
                        {note.description}
                      </p>
                    )}

                    {note.related_client_id && (
                      <div className="pt-0.5" onClick={(e) => e.stopPropagation()}>
                        <Link
                          href={`/dashboard/finances/clients/${note.related_client_id}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--cb-well)] border border-border text-foreground hover:bg-muted transition-colors"
                        >
                          <User className="w-2.5 h-2.5" />
                          <span className="truncate max-w-[140px]">
                            {note.client_name || t("linkedClient")}
                          </span>
                          <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Widget: Próximos Eventos de Calendario */}
      <div className="rounded-[var(--radius)] border border-border bg-card p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-secondary/40 dark:bg-foreground/90 text-secondary-foreground dark:text-background">
              <CalendarClock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight">
                {isEs ? "Próximos eventos" : "Upcoming events"}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {isEs ? "Reuniones y tareas agendadas" : "Scheduled meetings & tasks"}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => onNewEvent(selectedDate)}
            className="h-8 px-2.5 text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isEs ? "Evento" : "Event"}</span>
          </Button>
        </div>

        {upcomingEvents.length === 0 ? (
          <div className="py-5 px-4 text-center rounded-2xl border border-dashed border-border bg-muted/20">
            <CalendarIcon className="w-6 h-6 mx-auto mb-1.5 text-muted-foreground/50" />
            <p className="text-xs font-medium text-foreground">
              {isEs ? "Sin eventos próximos" : "No upcoming events"}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {upcomingEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => {
                  onSelectDate(new Date(ev.start_time));
                  onEditEvent(ev);
                }}
                className="p-3 rounded-2xl border border-border bg-muted/35 hover:bg-muted/65 transition-all cursor-pointer flex items-start gap-2.5"
              >
                {ev.type === "task" ? (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(ev);
                    }}
                    className="mt-0.5 cursor-pointer"
                  >
                    <Checkbox
                      checked={ev.status === "completed"}
                      disabled={isPending}
                      className="h-4 w-4 border-muted-foreground/60 data-[state=checked]:bg-foreground"
                    />
                  </div>
                ) : (
                  <Clock className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground truncate">
                      {ev.title}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                      {format(new Date(ev.start_time), "dd MMM · HH:mm", { locale: dateLocale })}
                    </span>
                  </div>
                  {ev.client_name && (
                    <span className="text-[11px] text-muted-foreground block truncate mt-0.5">
                      {ev.client_name}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Resumen rápido del día seleccionado */}
      <div className="rounded-[var(--radius)] border border-border bg-card p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-muted-foreground" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground capitalize">
              {format(
                selectedDate,
                locale === "es" ? "EEE d 'de' MMM" : "EEE, MMM d",
                { locale: dateLocale }
              )}
            </h3>
          </div>
          <span className="text-[11px] font-mono text-muted-foreground">
            {dayEvents.length} {isEs ? "eventos" : "events"}
          </span>
        </div>

        {dayEvents.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {t("noActivitiesToday")}
          </p>
        ) : (
          <div className="space-y-1.5">
            {dayEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => onEditEvent(ev)}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-muted/35 hover:bg-muted/65 text-xs cursor-pointer transition-colors"
              >
                <span className={cn("truncate font-medium", ev.status === "completed" && "line-through opacity-50")}>
                  {ev.title}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                  {format(new Date(ev.start_time), "HH:mm")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <NoteDialog
        open={noteDialogOpen}
        onOpenChange={setNoteDialogOpen}
        noteToEdit={noteToEdit}
        clients={clients}
      />
    </aside>
  );
}
