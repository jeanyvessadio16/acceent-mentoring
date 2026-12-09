"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  ExternalLink,
  ImagePlus,
  RefreshCw,
  Trash2,
  Video,
  XCircle,
} from "lucide-react";

import { syncSingleSessionCalendarAction } from "@/lib/actions/google-calendar";
import {
  cancelSessionAction,
  deleteSlotAction,
  updateSlotAction,
  type AvailabilitySlotApiItem,
  type MentorshipSessionApiItem,
} from "@/lib/actions/sessions";
import { CompleteSessionForm } from "@/components/forms/CompleteSessionForm";
import { CreateAvailabilitySlotForm } from "@/components/forms/CreateAvailabilitySlotForm";
import { RescheduleSessionForm } from "@/components/forms/RescheduleSessionForm";
import { SessionVisualForm } from "@/components/forms/SessionVisualForm";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { Button } from "@/components/ui/button";
import { SessionsScheduleCalendar } from "./SessionsScheduleCalendar";

interface MentorCalendarClientProps {
  initialSlots: AvailabilitySlotApiItem[];
  initialSessions: MentorshipSessionApiItem[];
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

const SESSION_BADGES: Record<string, { label: string; className: string }> = {
  SCHEDULED: {
    label: "Planifiée",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  RESCHEDULED: {
    label: "Reprogrammée",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  COMPLETED: {
    label: "Terminée",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  CANCELLED: {
    label: "Annulée",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

function getDayLabel(dayOfWeek: number | null): string {
  const found = DAYS_OF_WEEK.find((d) => d.value === dayOfWeek);
  return found ? found.label : "Date spécifique";
}

export function MentorCalendarClient({
  initialSlots,
  initialSessions,
}: MentorCalendarClientProps) {
  const router = useRouter();
  const [slots, setSlots] = useState<AvailabilitySlotApiItem[]>(initialSlots);
  const [sessions, setSessions] =
    useState<MentorshipSessionApiItem[]>(initialSessions);

  // Filtre sessions & actions en ligne
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(
    null
  );
  const [visualTargetId, setVisualTargetId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredSessions =
    statusFilter === "ALL"
      ? sessions
      : sessions.filter((s) => s.status === statusFilter);

  function handleToggleSlotActive(slot: AvailabilitySlotApiItem) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateSlotAction(slot.id, {
        isActive: !slot.isActive,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de modifier ce créneau.",
        });
        return;
      }
      setSlots((prev) =>
        prev.map((item) =>
          item.id === slot.id ? { ...item, isActive: !item.isActive } : item
        )
      );
      router.refresh();
    });
  }

  function handleDeleteSlot(slotId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteSlotAction(slotId);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible de supprimer ce créneau.",
        });
        return;
      }
      setSlots((prev) => prev.filter((item) => item.id !== slotId));
      setFeedback({ type: "success", text: "Créneau supprimé." });
      router.refresh();
    });
  }

  function handleSyncSessionCalendar(sessionId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await syncSingleSessionCalendarAction(sessionId);
      if (!res.ok || !res.data) {
        setFeedback({
          type: "error",
          text:
            res.error ??
            "Connectez d'abord votre compte Google Agenda ci-dessus.",
        });
        return;
      }
      setSessions((prev) =>
        prev.map((item) => (item.id === sessionId ? { ...item, ...res.data } : item))
      );
      setFeedback({
        type: "success",
        text: "Session synchronisée avec Google Agenda et lien Google Meet généré.",
      });
      router.refresh();
    });
  }

  function handleCancelSession(sessionId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await cancelSessionAction(sessionId);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Impossible d'annuler cette session.",
        });
        return;
      }
      setSessions((prev) =>
        prev.map((item) =>
          item.id === sessionId ? { ...item, status: "CANCELLED" } : item
        )
      );
      setFeedback({ type: "success", text: "Session annulée." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-medium ${feedback.type === "success"
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : "bg-red-50 border-red-200 text-red-700"
            }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Section 1 : Gestion des créneaux de disponibilité */}
      <section className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-bold text-foreground">
                Mes créneaux de disponibilité ({slots.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Définissez vos plages hebdomadaires ou ponctuelles ouvertes à la
                réservation.
              </p>
            </div>
          </div>
        </div>

        {slots.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Aucun créneau configuré pour le moment.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${slot.isActive
                  ? "bg-emerald-50/40 border-emerald-200/80"
                  : "bg-slate-50 border-slate-200 opacity-75"
                  }`}
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold text-foreground">
                    {slot.isRecurring
                      ? getDayLabel(slot.dayOfWeek)
                      : slot.specificDate
                        ? new Date(slot.specificDate).toLocaleDateString("fr-FR")
                        : "Ponctuel"}
                  </p>
                  <p className="text-xs text-muted-foreground font-medium">
                    {slot.startTime} – {slot.endTime}
                  </p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${slot.isActive
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-200 text-slate-700"
                      }`}
                  >
                    {slot.isActive ? "Actif" : "En pause"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={isPending}
                    onClick={() => handleToggleSlotActive(slot)}
                    className="rounded-full"
                  >
                    {slot.isActive ? "Désactiver" : "Activer"}
                  </Button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDeleteSlot(slot.id)}
                    aria-label="Supprimer ce créneau"
                    className="p-1.5 rounded-full text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <CreateAvailabilitySlotForm
          onCreated={(slot) => setSlots((prev) => [...prev, slot])}
          onFeedback={setFeedback}
        />
      </section>

      {/* Vue calendrier interactive Schedule-X */}
      <section className="bg-card rounded-3xl border border-border p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-border/70 pb-4">
          <Calendar className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-base font-bold text-foreground">
              Mon calendrier
            </h2>
            <p className="text-xs text-muted-foreground">
              Vos créneaux disponibles et vos rendez-vous réservés.
            </p>
          </div>
        </div>

        <SessionsScheduleCalendar
          sessions={filteredSessions}
          slots={slots}
          viewerRole="mentor"
        />
      </section>

      {/* Section 2 : Sessions réservées */}
      <section className="bg-white rounded-3xl border border-border p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-secondary" />
            <div>
              <h2 className="text-base font-bold text-foreground">
                Sessions de mentoring ({sessions.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Reprogrammez, clôturez avec compte-rendu ou annulez vos
                rendez-vous.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "SCHEDULED", "RESCHEDULED", "COMPLETED", "CANCELLED"] as const).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${statusFilter === key
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-muted-foreground border-border"
                    }`}
                >
                  {key === "ALL"
                    ? "Toutes"
                    : SESSION_BADGES[key]?.label ?? key}
                </button>
              )
            )}
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            Aucune session dans cette catégorie.
          </p>
        ) : (
          <div className="space-y-4">
            {filteredSessions.map((session) => {
              const menteeName = session.mentee
                ? `${session.mentee.prenom} ${session.mentee.nom}`.trim()
                : "Bénéficiaire";
              const badge =
                SESSION_BADGES[session.status] ?? SESSION_BADGES.SCHEDULED;
              const safeMeetingUrl = sanitizeExternalUrl(session.meetingUrl);
              const safeImageUrl = sanitizeExternalUrl(session.imageUrl);
              const isActionable =
                session.status === "SCHEDULED" ||
                session.status === "RESCHEDULED";

              return (
                <div
                  key={session.id}
                  className="p-4 rounded-2xl border border-border/80 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {safeImageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={safeImageUrl}
                          alt={session.titre}
                          className="w-16 h-12 rounded-xl object-cover border border-border shrink-0"
                        />
                      )}
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-foreground">
                            {session.titre}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Mentoré : {menteeName} ·{" "}
                          {new Date(session.dateDebut).toLocaleString("fr-FR")} –{" "}
                          {new Date(session.dateFin).toLocaleTimeString("fr-FR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        {session.notes && (
                          <p className="text-xs text-slate-600">
                            Notes : {session.notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={isPending}
                        onClick={() => {
                          setVisualTargetId(
                            visualTargetId === session.id ? null : session.id
                          );
                        }}
                        className="rounded-full"
                      >
                        <ImagePlus className="h-3 w-3 mr-1" />
                        Visuel
                      </Button>
                      {safeMeetingUrl && (
                        <a
                          href={safeMeetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/15"
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>Visio</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}

                      {sanitizeExternalUrl(session.googleEventHtmlLink) ? (
                        <a
                          href={sanitizeExternalUrl(session.googleEventHtmlLink)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100/70"
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          <span>Google Agenda</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : isActionable ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={isPending}
                          onClick={() => handleSyncSessionCalendar(session.id)}
                          className="rounded-full"
                        >
                          <Calendar className="h-3 w-3 mr-1" />
                          Sync Google Meet
                        </Button>
                      ) : null}

                      {isActionable && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={isPending}
                            onClick={() =>
                              setRescheduleTargetId((prev) =>
                                prev === session.id ? null : session.id
                              )
                            }
                            className="rounded-full"
                          >
                            <RefreshCw className="h-3 w-3 mr-1" />
                            Reprogrammer
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            disabled={isPending}
                            onClick={() => handleCancelSession(session.id)}
                            className="rounded-full"
                          >
                            <XCircle className="h-3 w-3 mr-1" />
                            Annuler
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {visualTargetId === session.id && (
                    <SessionVisualForm
                      sessionId={session.id}
                      initialImageUrl={session.imageUrl ?? null}
                      onUpdated={(nextImageUrl) => {
                        setSessions((prev) =>
                          prev.map((item) =>
                            item.id === session.id
                              ? { ...item, imageUrl: nextImageUrl }
                              : item
                          )
                        );
                        setVisualTargetId(null);
                      }}
                      onFeedback={setFeedback}
                    />
                  )}

                  {isActionable && (
                    <CompleteSessionForm
                      sessionId={session.id}
                      onCompleted={(notes) => {
                        setSessions((prev) =>
                          prev.map((item) =>
                            item.id === session.id
                              ? {
                                  ...item,
                                  status: "COMPLETED",
                                  notes: notes ?? item.notes,
                                }
                              : item
                          )
                        );
                      }}
                      onFeedback={setFeedback}
                    />
                  )}

                  {rescheduleTargetId === session.id && (
                    <RescheduleSessionForm
                      sessionId={session.id}
                      showMeetingUrl
                      onRescheduled={(updated) => {
                        setSessions((prev) =>
                          prev.map((item) =>
                            item.id === session.id
                              ? {
                                  ...item,
                                  status: "RESCHEDULED",
                                  dateDebut: updated.dateDebut,
                                  dateFin: updated.dateFin,
                                  meetingUrl: updated.meetingUrl,
                                }
                              : item
                          )
                        );
                        setRescheduleTargetId(null);
                      }}
                      onFeedback={setFeedback}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
