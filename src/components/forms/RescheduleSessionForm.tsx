"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import {
  rescheduleSessionAction,
  type MentorshipSessionApiItem,
} from "@/lib/actions/sessions";
import { getFirstZodError } from "@/lib/schemas/common";
import { rescheduleSessionSchema } from "@/lib/schemas/sessions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface RescheduleSessionFormProps {
  sessionId: string;
  showMeetingUrl?: boolean;
  onRescheduled: (updated: MentorshipSessionApiItem) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

export function RescheduleSessionForm({
  sessionId,
  showMeetingUrl = false,
  onRescheduled,
  onFeedback,
}: RescheduleSessionFormProps) {
  const router = useRouter();
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleStart, setRescheduleStart] = useState("10:00");
  const [rescheduleEnd, setRescheduleEnd] = useState("11:00");
  const [rescheduleUrl, setRescheduleUrl] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string) {
    setLocalError(message);
    onFeedback?.({ type: "error", text: message });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);
    onFeedback?.(null);

    if (!rescheduleDate || !rescheduleStart || !rescheduleEnd) {
      reportError("Merci de préciser la nouvelle date et les horaires.");
      return;
    }

    const startIso = new Date(`${rescheduleDate}T${rescheduleStart}:00`);
    const endIso = new Date(`${rescheduleDate}T${rescheduleEnd}:00`);
    if (Number.isNaN(startIso.getTime()) || Number.isNaN(endIso.getTime())) {
      reportError("Veuillez sélectionner une date et des horaires valides.");
      return;
    }

    const parsed = rescheduleSessionSchema.safeParse({
      dateDebut: startIso.toISOString(),
      dateFin: endIso.toISOString(),
      ...(showMeetingUrl ? { meetingUrl: rescheduleUrl } : {}),
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await rescheduleSessionAction(sessionId, parsed.data);
      if (!res.ok || !res.data) {
        reportError(res.error ?? "Impossible de reprogrammer cette session.");
        return;
      }

      setRescheduleDate("");
      setRescheduleUrl("");
      onRescheduled(res.data);
      onFeedback?.({ type: "success", text: "Session reprogrammée." });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={
        showMeetingUrl
          ? "p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
          : "p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2"
      }
    >
      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div
        className={
          showMeetingUrl
            ? "grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
            : "grid grid-cols-1 sm:grid-cols-10 gap-2 items-end"
        }
      >
        <div className={showMeetingUrl ? "sm:col-span-3 space-y-1" : "sm:col-span-4 space-y-1"}>
          <Label className="text-[11px]">
            Nouvelle date{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            type="date"
            value={rescheduleDate}
            onChange={(e) => setRescheduleDate(e.target.value)}
            required
            className="h-9 rounded-xl text-xs"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <Label className="text-[11px]">
            Début{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            type="time"
            value={rescheduleStart}
            onChange={(e) => setRescheduleStart(e.target.value)}
            required
            className="h-9 rounded-xl text-xs"
          />
        </div>
        <div className="sm:col-span-2 space-y-1">
          <Label className="text-[11px]">
            Fin{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            type="time"
            value={rescheduleEnd}
            onChange={(e) => setRescheduleEnd(e.target.value)}
            required
            className="h-9 rounded-xl text-xs"
          />
        </div>
        {showMeetingUrl && (
          <div className="sm:col-span-3 space-y-1">
            <Label className="text-[11px]">Lien visio (optionnel)</Label>
            <Input
              type="url"
              value={rescheduleUrl}
              onChange={(e) => setRescheduleUrl(e.target.value)}
              placeholder="https://meet..."
              className="h-9 rounded-xl text-xs"
            />
          </div>
        )}
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="sm:col-span-2 h-9 rounded-xl text-xs"
        >
          {isPending && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />}
          Valider
        </Button>
      </div>
    </form>
  );
}
