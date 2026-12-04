"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { BellRing, Loader2, Trash2 } from "lucide-react";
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

export function NoteDialog({
  open,
  onOpenChange,
  noteToEdit,
  clients = [],
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  noteToEdit?: CalendarEvent | null;
  clients?: Client[];
}) {
  const locale = useLocale();
  const isEs = locale === "es";
  const [submitting, setSubmitting] = useState(false);
  const nowIso = new Date().toISOString();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px] glass-float border-[var(--cb-rim)] text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <BellRing className="w-4 h-4 text-foreground/80" />
            <span>
              {noteToEdit
                ? isEs ? "Editar nota o alerta" : "Edit note or alert"
                : isEs ? "Nueva nota / alerta" : "New note / alert"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isEs
              ? "Crea recordatorios rápidos o alertas enlazadas a un cliente sin ocupar el calendario."
              : "Create quick reminders or client-linked alerts outside the calendar."}
          </DialogDescription>
        </DialogHeader>

        <form
          action={async (formData) => {
            setSubmitting(true);
            try {
              const res = await createEvent(null, formData);
              if (res?.message === "Success") {
                toast.success(isEs ? "Nota guardada" : "Note saved");
                onOpenChange(false);
              } else {
                toast.error(res?.message || (isEs ? "No se pudo guardar" : "Could not save"));
              }
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-4 py-1"
        >
          {noteToEdit?.id && <input type="hidden" name="id" value={noteToEdit.id} />}
          <input type="hidden" name="type" value="reminder" />
          <input
            type="hidden"
            name="start_time"
            value={noteToEdit ? new Date(noteToEdit.start_time).toISOString() : nowIso}
          />
          <input
            type="hidden"
            name="end_time"
            value={noteToEdit ? new Date(noteToEdit.end_time).toISOString() : nowIso}
          />

          <div className="space-y-1.5">
            <Label htmlFor="note-title" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {isEs ? "Recordatorio / Alerta" : "Reminder / Alert"}
            </Label>
            <Input
              id="note-title"
              name="title"
              defaultValue={noteToEdit?.title}
              placeholder={
                isEs
                  ? "Ej: Avisar que la próxima semana no nos reunimos"
                  : "E.g. Let client know we won't meet next week"
              }
              className="text-xs bg-background border-border"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {isEs ? "Cliente vinculado" : "Linked client"}
              </Label>
              <Select
                name="related_client_id"
                defaultValue={noteToEdit?.related_client_id || "none"}
              >
                <SelectTrigger className="w-full text-xs bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-foreground max-h-56">
                  <SelectItem value="none">
                    {isEs ? "Nota general (sin cliente)" : "General note (no client)"}
                  </SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} {c.brand ? `(${c.brand})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {isEs ? "Nivel de alerta" : "Alert level"}
              </Label>
              <Select name="priority" defaultValue={noteToEdit?.priority || "high"}>
                <SelectTrigger className="w-full text-xs bg-background border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-foreground">
                  <SelectItem value="medium">{isEs ? "Nota normal" : "Standard note"}</SelectItem>
                  <SelectItem value="high">{isEs ? "Alerta importante" : "Important alert"}</SelectItem>
                  <SelectItem value="urgent">{isEs ? "Alerta urgente" : "Urgent alert"}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="note-desc" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {isEs ? "Detalle adicional (opcional)" : "Additional details (optional)"}
            </Label>
            <Textarea
              id="note-desc"
              name="description"
              defaultValue={noteToEdit?.description || ""}
              placeholder={isEs ? "Contexto o mensaje para recordar..." : "Context to remember..."}
              className="text-xs bg-background border-border min-h-[75px]"
            />
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between pt-3 border-t border-border/50">
            {noteToEdit ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={async () => {
                  await deleteEvent(noteToEdit.id);
                  toast.success(isEs ? "Nota eliminada" : "Note deleted");
                  onOpenChange(false);
                }}
                className="text-xs"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                {isEs ? "Eliminar" : "Delete"}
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
                {isEs ? "Cancelar" : "Cancel"}
              </Button>
              <Button type="submit" size="sm" disabled={submitting} className="text-xs">
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{noteToEdit ? (isEs ? "Guardar" : "Save") : (isEs ? "Crear nota" : "Create note")}</span>
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
