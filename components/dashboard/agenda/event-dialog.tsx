"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CalendarEvent, Client } from "@/lib/definitions";
import { createEvent, deleteEvent } from "@/lib/actions/agenda";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function EventDialog({
  open,
  onOpenChange,
  selectedDate,
  eventToEdit,
  clients = [],
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate?: Date;
  eventToEdit?: CalendarEvent | null;
  clients?: Client[];
}) {
  const t = useTranslations("Agenda");
  const [submitting, setSubmitting] = useState(false);

  const initialStart = useMemo(() => {
    if (eventToEdit) return new Date(eventToEdit.start_time);
    if (selectedDate) {
      const d = new Date(selectedDate);
      // Si viene de un día del almanaque (00:00), usar 09:00; si viene de un slot horario, respetar esa hora
      if (d.getHours() === 0 && d.getMinutes() === 0) {
        d.setHours(9, 0, 0, 0);
      }
      return d;
    }
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    return d;
  }, [eventToEdit, selectedDate]);

  const [startDateStr, setStartDateStr] = useState(() => format(initialStart, "yyyy-MM-dd"));
  const [startTimeStr, setStartTimeStr] = useState(() => format(initialStart, "HH:mm"));
  const [durationOption, setDurationOption] = useState<string>("60");
  const [customEndStr, setCustomEndStr] = useState(() =>
    eventToEdit
      ? format(new Date(eventToEdit.end_time), "yyyy-MM-dd'T'HH:mm")
      : format(new Date(initialStart.getTime() + 60 * 60 * 1000), "yyyy-MM-dd'T'HH:mm")
  );

  useEffect(() => {
    if (!open) return;
    setStartDateStr(format(initialStart, "yyyy-MM-dd"));
    setStartTimeStr(format(initialStart, "HH:mm"));
    if (eventToEdit) {
      const diffMins = Math.round(
        (new Date(eventToEdit.end_time).getTime() - new Date(eventToEdit.start_time).getTime()) / 60000
      );
      if (diffMins >= 1430) {
        setDurationOption("all_day");
      } else if (["15", "60", "120", "240"].includes(String(diffMins))) {
        setDurationOption(String(diffMins));
      } else {
        setDurationOption("custom");
      }
      setCustomEndStr(format(new Date(eventToEdit.end_time), "yyyy-MM-dd'T'HH:mm"));
    } else {
      setDurationOption("60");
      setCustomEndStr(format(new Date(initialStart.getTime() + 60 * 60 * 1000), "yyyy-MM-dd'T'HH:mm"));
    }
  }, [open, initialStart, eventToEdit]);

  const computedStartIso = useMemo(() => {
    const time = durationOption === "all_day" ? "00:00" : startTimeStr || "09:00";
    const d = new Date(`${startDateStr}T${time}`);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  }, [startDateStr, startTimeStr, durationOption]);

  const computedEndIso = useMemo(() => {
    if (durationOption === "all_day") {
      const d = new Date(`${startDateStr}T23:59`);
      return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
    }
    if (durationOption === "custom") {
      const d = new Date(customEndStr);
      return isNaN(d.getTime()) ? computedStartIso : d.toISOString();
    }
    const mins = Number(durationOption) || 60;
    const start = new Date(computedStartIso);
    return new Date(start.getTime() + mins * 60 * 1000).toISOString();
  }, [startDateStr, durationOption, customEndStr, computedStartIso]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] glass-float border-[var(--cb-rim)] text-foreground">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-foreground">
            {eventToEdit ? t("dialogEditTitle") : t("dialogCreateTitle")}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {eventToEdit ? t("dialogEditDesc") : t("dialogCreateDesc")}
          </DialogDescription>
        </DialogHeader>

        <form
          action={async (formData) => {
            setSubmitting(true);
            try {
              const res = await createEvent(null, formData);
              if (res?.message === "Success") {
                toast.success(eventToEdit ? t("saveChanges") : t("createEventButton"));
                onOpenChange(false);
              } else {
                toast.error(res?.message || "No se pudo guardar el evento.");
              }
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-4 py-2"
        >
          {eventToEdit?.id && <input type="hidden" name="id" value={eventToEdit.id} />}

          {/* Título */}
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("fieldTitle")}
            </Label>
            <Input
              id="title"
              name="title"
              defaultValue={eventToEdit?.title}
              placeholder={t("fieldTitlePlaceholder")}
              className="text-xs bg-background border-border"
              required
            />
          </div>

          {/* Tipo (Solo Reunión o Tarea; las notas tienen su propio flujo) y Prioridad */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="type" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {t("fieldType")}
              </Label>
              <Select
                name="type"
                defaultValue={eventToEdit?.type === "task" ? "task" : "meeting"}
              >
                <SelectTrigger className="w-full text-xs bg-background border-border">
                  <SelectValue placeholder={t("fieldType")} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-foreground">
                  <SelectItem value="meeting">{t("typeMeeting")}</SelectItem>
                  <SelectItem value="task">{t("typeTask")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="priority" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {t("fieldPriority")}
              </Label>
              <Select name="priority" defaultValue={eventToEdit?.priority || "medium"}>
                <SelectTrigger className="w-full text-xs bg-background border-border">
                  <SelectValue placeholder={t("fieldPriority")} />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-foreground">
                  <SelectItem value="low">{t("priorityLow")}</SelectItem>
                  <SelectItem value="medium">{t("priorityMedium")}</SelectItem>
                  <SelectItem value="high">{t("priorityHigh")}</SelectItem>
                  <SelectItem value="urgent">{t("priorityUrgent")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Cliente Asociado (Opcional) */}
          <div className="space-y-1.5">
            <Label htmlFor="related_client_id" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("fieldClient")}
            </Label>
            <Select
              name="related_client_id"
              defaultValue={eventToEdit?.related_client_id || "none"}
            >
              <SelectTrigger className="w-full text-xs bg-background border-border">
                <SelectValue placeholder={t("clientPlaceholder")} />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-foreground max-h-56">
                <SelectItem value="none">{t("clientNone")}</SelectItem>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} {c.brand ? `(${c.brand})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Fecha, Hora de Inicio y Duración */}
          <input type="hidden" name="start_time" value={computedStartIso} />
          <input type="hidden" name="end_time" value={computedEndIso} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="start_date_ui" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Fecha
              </Label>
              <Input
                id="start_date_ui"
                type="date"
                value={startDateStr}
                onChange={(e) => setStartDateStr(e.target.value)}
                className="text-xs bg-background border-border font-mono"
                required
              />
            </div>

            {durationOption !== "all_day" && (
              <div className="space-y-1.5">
                <Label htmlFor="start_time_ui" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Hora inicio
                </Label>
                <Input
                  id="start_time_ui"
                  type="time"
                  value={startTimeStr}
                  onChange={(e) => setStartTimeStr(e.target.value)}
                  className="text-xs bg-background border-border font-mono"
                  required
                />
              </div>
            )}

            <div className={durationOption === "all_day" ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}>
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Duración
              </Label>
              <Select value={durationOption} onValueChange={setDurationOption}>
                <SelectTrigger className="w-full text-xs bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-foreground">
                  <SelectItem value="all_day">Todo el día</SelectItem>
                  <SelectItem value="15">15 minutos</SelectItem>
                  <SelectItem value="60">1 hora</SelectItem>
                  <SelectItem value="120">2 horas</SelectItem>
                  <SelectItem value="240">4 horas</SelectItem>
                  <SelectItem value="custom">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {durationOption === "custom" && (
            <div className="space-y-1.5">
              <Label htmlFor="custom_end_ui" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {t("fieldEnd")}
              </Label>
              <Input
                id="custom_end_ui"
                type="datetime-local"
                value={customEndStr}
                onChange={(e) => setCustomEndStr(e.target.value)}
                className="text-xs bg-background border-border font-mono"
                required
              />
            </div>
          )}

          {/* Descripción */}
          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("fieldNotes")}
            </Label>
            <Textarea
              id="description"
              name="description"
              placeholder={t("fieldNotesPlaceholder")}
              defaultValue={eventToEdit?.description || ""}
              className="text-xs bg-background border-border min-h-[70px]"
            />
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between pt-3 border-t border-border/50">
            {eventToEdit ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={async () => {
                  if (confirm(t("confirmDeleteEvent"))) {
                    await deleteEvent(eventToEdit.id);
                    onOpenChange(false);
                  }
                }}
                className="text-xs"
              >
                {t("deleteEventButton")}
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="text-xs"
              >
                {t("cancelButton")}
              </Button>
              <Button type="submit" size="sm" disabled={submitting} className="text-xs">
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{eventToEdit ? t("saveChanges") : t("createEventButton")}</span>
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
