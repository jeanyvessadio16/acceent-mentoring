"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";

import {
  createSlotAction,
  type AvailabilitySlotApiItem,
} from "@/lib/actions/sessions";
import { getFirstZodError } from "@/lib/schemas/common";
import { createSlotSchema } from "@/lib/schemas/sessions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface CreateAvailabilitySlotFormProps {
  onCreated: (slot: AvailabilitySlotApiItem) => void;
  onFeedback?: (fb: { type: "success" | "error"; text: string } | null) => void;
}

const DAYS_OF_WEEK = [
  { value: 1, label: "Lundi" },
  { value: 2, label: "Mardi" },
  { value: 3, label: "Mercredi" },
  { value: 4, label: "Jeudi" },
  { value: 5, label: "Vendredi" },
  { value: 6, label: "Samedi" },
  { value: 0, label: "Dimanche" },
];

export function CreateAvailabilitySlotForm({
  onCreated,
  onFeedback,
}: CreateAvailabilitySlotFormProps) {
  const router = useRouter();
  const [isRecurring, setIsRecurring] = useState(true);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [specificDate, setSpecificDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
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

    const parsed = createSlotSchema.safeParse({
      dayOfWeek: isRecurring ? dayOfWeek : undefined,
      specificDate:
        !isRecurring && specificDate
          ? `${specificDate}T12:00:00.000Z`
          : undefined,
      startTime,
      endTime,
      isRecurring,
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await createSlotAction(parsed.data);

      if (!res.ok || !res.data) {
        reportError(res.error ?? "Impossible de créer ce créneau.");
        return;
      }

      onCreated(res.data);
      onFeedback?.({
        type: "success",
        text: "Créneau de disponibilité ajouté.",
      });
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="pt-4 border-t border-border/70 space-y-2"
    >
      {localError && !onFeedback && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-3 space-y-1">
          <Label htmlFor="slot-type" className="text-xs">
            Fréquence{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="slot-type"
            value={isRecurring ? "RECURRING" : "ONE_TIME"}
            onChange={(e) => setIsRecurring(e.target.value === "RECURRING")}
            className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
          >
            <option value="RECURRING">Hebdomadaire récurrent</option>
            <option value="ONE_TIME">Date spécifique</option>
          </select>
        </div>

        {isRecurring ? (
          <div className="sm:col-span-3 space-y-1">
            <Label htmlFor="slot-day" className="text-xs">
              Jour{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <select
              id="slot-day"
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs"
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="sm:col-span-3 space-y-1">
            <Label htmlFor="slot-date" className="text-xs">
              Date{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="slot-date"
              type="date"
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
              required
              className="h-9 rounded-xl text-xs"
            />
          </div>
        )}

        <div className="sm:col-span-2 space-y-1">
          <Label htmlFor="slot-start" className="text-xs">
            Début{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="slot-start"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
            className="h-9 rounded-xl text-xs"
          />
        </div>

        <div className="sm:col-span-2 space-y-1">
          <Label htmlFor="slot-end" className="text-xs">
            Fin{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="slot-end"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
            className="h-9 rounded-xl text-xs"
          />
        </div>

        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="sm:col-span-2 rounded-xl h-9 text-xs"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5 mr-1" />
          )}
          Ajouter
        </Button>
      </div>
    </form>
  );
}
