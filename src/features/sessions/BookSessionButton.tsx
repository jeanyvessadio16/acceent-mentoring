"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  X,
} from "lucide-react";

import {
  bookSessionAction,
  getMentorSlotsAction,
  type AvailabilitySlotApiItem,
} from "@/lib/actions/sessions";
import { getFirstZodError } from "@/lib/schemas/common";
import { bookSessionSchema } from "@/lib/schemas/sessions";
import { ROUTES } from "@/lib/constants";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { readVisualFileAsDataUrl } from "@/lib/utils/visual-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SessionsScheduleCalendar } from "./SessionsScheduleCalendar";

interface BookSessionButtonProps {
  mentorId: string;
  mentorName: string;
  programId?: string;
  isAvailable?: boolean;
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

export function BookSessionButton({
  mentorId,
  mentorName,
  programId,
  isAvailable = true,
}: BookSessionButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [slots, setSlots] = useState<AvailabilitySlotApiItem[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [titre, setTitre] = useState(`Session de mentoring avec ${mentorName}`);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleOpenModal() {
    setOpen(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoadingSlots(true);
    getMentorSlotsAction(mentorId)
      .then((res) => {
        if (res.ok) {
          setSlots(res.data);
        }
      })
      .finally(() => {
        setLoadingSlots(false);
      });
  }

  function handleSelectSlot(slotId: string) {
    setSelectedSlotId(slotId);
    setErrorMessage(null);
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

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) ?? null;

  async function handleVisualFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = await readVisualFileAsDataUrl(file);
    if (!parsed.ok) {
      setErrorMessage(parsed.error);
      e.target.value = "";
      return;
    }
    setErrorMessage(null);
    setImageBase64(parsed.dataUrl);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!titre.trim() || !date || !startTime || !endTime) {
      setErrorMessage(
        "Merci de renseigner le titre, la date et l'horaire souhaités."
      );
      return;
    }

    if (selectedSlot) {
      if (selectedSlot.isRecurring && selectedSlot.dayOfWeek !== null) {
        const [y, m, d] = date.split("-").map(Number);
        const pickedDay = new Date(y, (m || 1) - 1, d || 1).getDay();
        if (pickedDay !== selectedSlot.dayOfWeek) {
          const dayLabel = DAY_NAMES[selectedSlot.dayOfWeek] ?? "ce jour";
          setErrorMessage(
            `Ce créneau récurrent est réservé au ${dayLabel}. Veuillez choisir un ${dayLabel} ou passer en « Sélection libre ».`
          );
          return;
        }
      } else if (!selectedSlot.isRecurring && selectedSlot.specificDate) {
        const expectedDate = selectedSlot.specificDate.slice(0, 10);
        if (date !== expectedDate) {
          setErrorMessage(
            `Ce créneau ponctuel est fixé au ${new Date(
              selectedSlot.specificDate
            ).toLocaleDateString("fr-FR")}.`
          );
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
      setErrorMessage(
        "L'heure de fin doit être strictement postérieure à l'heure de début."
      );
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
      setOpen(false);
      router.push(ROUTES.BENEFICIARY.SESSIONS);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={handleOpenModal}
        disabled={!isAvailable}
        className="rounded-full px-5"
      >
        <CalendarPlus className="h-4 w-4 mr-2" />
        Réserver une session
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-session-title"
        >
          <div className="bg-white rounded-3xl border border-border shadow-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2
                  id="book-session-title"
                  className="text-lg font-bold text-foreground"
                >
                  Réserver une session avec {mentorName}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Choisissez un créneau disponible dans le calendrier ou proposez un horaire.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="p-1.5 rounded-full text-muted-foreground hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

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
                    className="h-9 w-full rounded-xl border border-input bg-white px-3 text-xs"
                  >
                    <option value="">-- Sélection libre ou choisir un créneau --</option>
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
                      Prochain {DAY_NAMES[selectedSlot.dayOfWeek]} sélectionné automatiquement (vous pouvez aussi cliquer sur une autre date dans le calendrier).
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0" />
                <span>
                  Ce mentor n&apos;a pas encore listé de créneaux fixes : proposez
                  directement une date et un horaire ci-dessous.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="book-title">Titre de la session *</Label>
                <Input
                  id="book-title"
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  required
                  className="rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="book-date">Date *</Label>
                  <Input
                    id="book-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="book-start">Début *</Label>
                  <Input
                    id="book-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="book-end">Fin *</Label>
                  <Input
                    id="book-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="book-url">Lien visioconférence (optionnel)</Label>
                <Input
                  id="book-url"
                  type="url"
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="rounded-xl"
                />
                <p className="text-[11px] text-muted-foreground">
                  Laissez vide pour générer automatiquement un lien Google Meet si
                  Google Agenda est connecté.
                </p>
              </div>

              <div className="space-y-2 rounded-2xl border border-border/80 bg-slate-50/60 p-3.5">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <ImagePlus className="h-3.5 w-3.5 text-primary" />
                  Visuel de la session (optionnel — JPG, PNG, WEBP max 5 Mo)
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <Input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleVisualFileChange}
                    className="rounded-xl bg-white text-xs"
                  />
                  <Input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      if (e.target.value.trim()) setImageBase64(null);
                    }}
                    placeholder="Ou lien d'image https://..."
                    className="rounded-xl bg-white text-xs"
                  />
                </div>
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
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Sujets à aborder pendant cette session..."
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                />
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
                  onClick={() => setOpen(false)}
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
        </div>
      )}
    </>
  );
}
