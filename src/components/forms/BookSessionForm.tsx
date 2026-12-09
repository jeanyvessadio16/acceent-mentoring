"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, ImagePlus, Loader2 } from "lucide-react";

import {
  bookSessionAction,
  type AvailabilitySlotApiItem,
} from "@/lib/actions/sessions";
import { ROUTES } from "@/lib/constants";
import { getFirstZodError, getZodFieldErrors } from "@/lib/schemas/common";
import { bookSessionSchema } from "@/lib/schemas/sessions";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { readVisualFileAsDataUrl } from "@/lib/utils/visual-upload";
import { SessionsScheduleCalendar } from "@/features/sessions/SessionsScheduleCalendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface BookSessionFormProps {
  mentorId: string;
  mentorName: string;
  programId?: string;
  slots: AvailabilitySlotApiItem[];
  loadingSlots: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const DAY_NAMES = [
  "Dimanche",
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
];

function formatLocalDateYmd(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getNextDateForDayOfWeek(
  targetDay: number,
  slotStartTime?: string
): string {
  const now = new Date();
  const currentDay = now.getDay();
  let daysToAdd = (targetDay - currentDay + 7) % 7;

  if (daysToAdd === 0 && slotStartTime) {
    const [hStr, mStr] = slotStartTime.split(":");
    const slotToday = new Date(now);
    slotToday.setHours(Number(hStr) || 0, Number(mStr) || 0, 0, 0);
    if (slotToday <= now) {
      daysToAdd = 7;
    }
  } else if (daysToAdd === 0) {
    daysToAdd = 7;
  }

  const next = new Date(now);
  next.setDate(now.getDate() + daysToAdd);
  return formatLocalDateYmd(next);
}

export function BookSessionForm({
  mentorId,
  mentorName,
  programId,
  slots,
  loadingSlots,
  onClose,
  onSuccess,
}: BookSessionFormProps) {
  const router = useRouter();
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [titre, setTitre] = useState(`Session de mentoring avec ${mentorName}`);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) ?? null;

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSelectSlot(slotId: string) {
    setSelectedSlotId(slotId);
    setErrorMessage(null);
    clearFieldError("dateDebut");
    clearFieldError("dateFin");
    const chosen = slots.find((s) => s.id === slotId);
    if (!chosen) return;
    setStartTime(chosen.startTime);
    setEndTime(chosen.endTime);
    if (chosen.specificDate) {
      setDate(chosen.specificDate.slice(0, 10));
    } else if (chosen.isRecurring && chosen.dayOfWeek !== null) {
      setDate(getNextDateForDayOfWeek(chosen.dayOfWeek, chosen.startTime));
    }
  }

  async function handleVisualFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await readVisualFileAsDataUrl(file);
    if (!parsed.ok) {
      setFieldErrors((prev) => ({ ...prev, imageUrl: parsed.error }));
      setErrorMessage(parsed.error);
      e.target.value = "";
      return;
    }
    clearFieldError("imageUrl");
    setErrorMessage(null);
    setImageBase64(parsed.dataUrl);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setFieldErrors({});

    if (!titre.trim() || !date || !startTime || !endTime) {
      const msg =
        "Merci de renseigner le titre, la date et l'horaire souhaités.";
      setFieldErrors({
        ...(!titre.trim() ? { titre: "Veuillez indiquer un titre." } : {}),
        ...(!date ? { dateDebut: "Veuillez choisir une date." } : {}),
      });
      setErrorMessage(msg);
      return;
    }

    if (selectedSlot) {
      if (selectedSlot.isRecurring && selectedSlot.dayOfWeek !== null) {
        const [y, m, d] = date.split("-").map(Number);
        const pickedDay = new Date(y, (m || 1) - 1, d || 1).getDay();
        if (pickedDay !== selectedSlot.dayOfWeek) {
          const dayLabel = DAY_NAMES[selectedSlot.dayOfWeek] ?? "ce jour";
          const msg = `Ce créneau récurrent est réservé au ${dayLabel}. Veuillez choisir un ${dayLabel} ou passer en « Sélection libre ».`;
          setFieldErrors({ dateDebut: msg });
          setErrorMessage(msg);
          return;
        }
      } else if (!selectedSlot.isRecurring && selectedSlot.specificDate) {
        const expectedDate = selectedSlot.specificDate.slice(0, 10);
        if (date !== expectedDate) {
          const msg = `Ce créneau ponctuel est fixé au ${new Date(
            selectedSlot.specificDate
          ).toLocaleDateString("fr-FR")}.`;
          setFieldErrors({ dateDebut: msg });
          setErrorMessage(msg);
          return;
        }
      }
    }

    const startIso = new Date(`${date}T${startTime}:00`);
    const endIso = new Date(`${date}T${endTime}:00`);
    if (
      Number.isNaN(startIso.getTime()) ||
      Number.isNaN(endIso.getTime()) ||
      endIso <= startIso
    ) {
      const msg =
        "L'heure de fin doit être strictement postérieure à l'heure de début.";
      setFieldErrors({ dateFin: msg });
      setErrorMessage(msg);
      return;
    }

    const parsed = bookSessionSchema.safeParse({
      mentorId,
      programId: programId || undefined,
      slotId: selectedSlotId || undefined,
      titre,
      dateDebut: startIso.toISOString(),
      dateFin: endIso.toISOString(),
      imageUrl: imageBase64 ? undefined : imageUrl,
      imageBase64: imageBase64 || undefined,
      meetingUrl,
      notes,
    });

    if (!parsed.success) {
      setFieldErrors(getZodFieldErrors(parsed.error));
      setErrorMessage(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const result = await bookSessionAction(parsed.data);

      if (!result.ok) {
        setErrorMessage(
          result.error ?? "Impossible de réserver cette session."
        );
        return;
      }

      setSuccessMessage("Votre session a bien été réservée !");
      onSuccess?.();
      onClose();
      router.push(ROUTES.BENEFICIARY.SESSIONS);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {loadingSlots ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Chargement des disponibilités du mentor...</span>
        </div>
      ) : slots.length > 0 ? (
        <div className="space-y-3">
          <SessionsScheduleCalendar
            sessions={[]}
            slots={slots}
            viewerRole="beneficiary"
            compact
            onSelectSlot={(chosenSlot, dateYmd) => {
              setSelectedSlotId(chosenSlot.id);
              setDate(dateYmd);
              setStartTime(chosenSlot.startTime);
              setEndTime(chosenSlot.endTime);
              setErrorMessage(null);
              clearFieldError("dateDebut");
              clearFieldError("dateFin");
            }}
          />

          <div className="space-y-1.5">
            <Label htmlFor="slot-picker" className="text-xs font-semibold">
              Créneaux configurés par le mentor
            </Label>
            <select
              id="slot-picker"
              value={selectedSlotId}
              onChange={(e) => handleSelectSlot(e.target.value)}
              className="h-9 w-full rounded-xl border border-input bg-background text-foreground px-3 text-xs"
            >
              <option value="">
                -- Sélection libre ou choisir un créneau --
              </option>
              {slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.isRecurring && slot.dayOfWeek !== null
                    ? `${DAY_NAMES[slot.dayOfWeek] ?? "Jour"} : `
                    : slot.specificDate
                      ? `${new Date(slot.specificDate).toLocaleDateString(
                          "fr-FR"
                        )} : `
                      : ""}
                  {slot.startTime} – {slot.endTime}
                </option>
              ))}
            </select>
            {selectedSlot?.isRecurring && selectedSlot.dayOfWeek !== null && (
              <p className="text-[11px] text-emerald-700">
                Prochain {DAY_NAMES[selectedSlot.dayOfWeek]} sélectionné
                automatiquement (vous pouvez aussi cliquer sur une autre date
                dans le calendrier).
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-muted/50 border border-border text-xs text-muted-foreground flex items-center gap-2">
          <Clock className="h-4 w-4 shrink-0" />
          <span>
            Ce mentor n&apos;a pas encore listé de créneaux fixes : proposez
            directement une date et un horaire ci-dessous.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="book-title">
            Titre de la session{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="book-title"
            value={titre}
            onChange={(e) => {
              clearFieldError("titre");
              setTitre(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.titre)}
            required
            className={`rounded-xl bg-background ${
              fieldErrors.titre ? "border-destructive" : ""
            }`}
          />
          {fieldErrors.titre && (
            <p className="text-xs text-destructive">{fieldErrors.titre}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="book-date">
              Date{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="book-date"
              type="date"
              value={date}
              onChange={(e) => {
                clearFieldError("dateDebut");
                setDate(e.target.value);
              }}
              aria-invalid={Boolean(fieldErrors.dateDebut)}
              required
              className={`rounded-xl bg-background ${
                fieldErrors.dateDebut ? "border-destructive" : ""
              }`}
            />
            {fieldErrors.dateDebut && (
              <p className="text-xs text-destructive">
                {fieldErrors.dateDebut}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="book-start">
              Début{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="book-start"
              type="time"
              value={startTime}
              onChange={(e) => {
                clearFieldError("dateDebut");
                setStartTime(e.target.value);
              }}
              aria-invalid={Boolean(fieldErrors.dateDebut)}
              required
              className={`rounded-xl bg-background ${
                fieldErrors.dateDebut ? "border-destructive" : ""
              }`}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="book-end">
              Fin{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="book-end"
              type="time"
              value={endTime}
              onChange={(e) => {
                clearFieldError("dateFin");
                setEndTime(e.target.value);
              }}
              aria-invalid={Boolean(fieldErrors.dateFin)}
              required
              className={`rounded-xl bg-background ${
                fieldErrors.dateFin ? "border-destructive" : ""
              }`}
            />
            {fieldErrors.dateFin && (
              <p className="text-xs text-destructive">{fieldErrors.dateFin}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="book-url">Lien visioconférence (optionnel)</Label>
          <Input
            id="book-url"
            type="url"
            value={meetingUrl}
            onChange={(e) => {
              clearFieldError("meetingUrl");
              setMeetingUrl(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.meetingUrl)}
            placeholder="https://meet.google.com/..."
            className={`rounded-xl bg-background ${
              fieldErrors.meetingUrl ? "border-destructive" : ""
            }`}
          />
          {fieldErrors.meetingUrl && (
            <p className="text-xs text-destructive">{fieldErrors.meetingUrl}</p>
          )}
          <p className="text-[11px] text-muted-foreground">
            Laissez vide pour générer automatiquement un lien Google Meet si
            Google Agenda est connecté.
          </p>
        </div>

        <div className="space-y-2 rounded-2xl border border-border/80 bg-muted/40 p-3.5">
          <Label className="text-xs font-semibold flex items-center gap-1.5">
            <ImagePlus className="h-3.5 w-3.5 text-primary" />
            Visuel de la session (optionnel — JPG, PNG, WEBP max 5 Mo)
          </Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleVisualFileChange}
              className="rounded-xl bg-background text-xs"
            />
            <Input
              type="url"
              value={imageUrl}
              onChange={(e) => {
                clearFieldError("imageUrl");
                setImageUrl(e.target.value);
                if (e.target.value.trim()) setImageBase64(null);
              }}
              aria-invalid={Boolean(fieldErrors.imageUrl)}
              placeholder="Ou lien d'image https://..."
              className={`rounded-xl bg-background text-xs ${
                fieldErrors.imageUrl ? "border-destructive" : ""
              }`}
            />
          </div>
          {fieldErrors.imageUrl && (
            <p className="text-xs text-destructive">{fieldErrors.imageUrl}</p>
          )}
          {(imageBase64 || sanitizeExternalUrl(imageUrl)) && (
            <div className="flex items-center gap-2.5 pt-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageBase64 || sanitizeExternalUrl(imageUrl)!}
                alt="Aperçu du visuel"
                className="h-12 w-20 rounded-xl object-cover border border-border"
              />
              <button
                type="button"
                onClick={() => {
                  setImageBase64(null);
                  setImageUrl("");
                }}
                className="text-xs text-muted-foreground hover:text-red-600"
              >
                Retirer
              </button>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="book-notes">Ordre du jour / Notes</Label>
          <textarea
            id="book-notes"
            value={notes}
            onChange={(e) => {
              clearFieldError("notes");
              setNotes(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.notes)}
            rows={2}
            placeholder="Sujets à aborder pendant cette session..."
            className={`w-full rounded-xl border bg-background text-foreground px-3 py-2 text-sm ${
              fieldErrors.notes ? "border-destructive" : "border-input"
            }`}
          />
          {fieldErrors.notes && (
            <p className="text-xs text-destructive">{fieldErrors.notes}</p>
          )}
        </div>

        {errorMessage && (
          <p className="text-xs font-medium text-red-600">{errorMessage}</p>
        )}

        {successMessage && (
          <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" />
            <span>{successMessage}</span>
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-full"
          >
            Annuler
          </Button>
          <Button type="submit" disabled={isPending} className="rounded-full">
            {isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
            Confirmer la réservation
          </Button>
        </div>
      </form>
    </div>
  );
}
