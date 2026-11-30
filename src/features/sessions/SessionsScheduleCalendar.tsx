"use client";

import "temporal-polyfill/global";
import "@schedule-x/theme-default/dist/index.css";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ScheduleXCalendar, useNextCalendarApp } from "@schedule-x/react";
import {
  createViewDay,
  createViewList,
  createViewMonthAgenda,
  createViewMonthGrid,
  createViewWeek,
  type CalendarEventExternal,
} from "@schedule-x/calendar";
import {
  CalendarCheck,
  CalendarDays,
  Clock,
  ExternalLink,
  User,
  Video,
  X,
} from "lucide-react";

import {
  getResolvedThemeSnapshot,
  subscribeTheme,
  type ResolvedTheme,
} from "@/lib/theme";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_CALENDAR_TIMEZONE,
  SESSION_CALENDARS,
  mapAvailabilitySlotsToScheduleXEvents,
  mapSessionsToScheduleXEvents,
  parseSlotEventId,
  pickInitialSelectedDate,
  sanitizeScheduleXEventId,
  type CalendarAvailabilitySlotInput,
  type CalendarSessionInput,
} from "./schedule-x-mapper";

interface SessionsScheduleCalendarProps {
  sessions: CalendarSessionInput[];
  slots?: CalendarAvailabilitySlotInput[];
  viewerRole: "mentor" | "beneficiary" | "admin";
  defaultView?: "week" | "month-grid" | "day" | "month-agenda" | "list";
  compact?: boolean;
  onSelectSlot?: (slot: CalendarAvailabilitySlotInput, dateYmd: string) => void;
}

function getServerThemeSnapshot(): ResolvedTheme {
  return "light";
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

const STATUS_LEGEND = [
  { key: "scheduled", label: "Planifiée", dotClass: "bg-primary" },
  { key: "rescheduled", label: "Reprogrammée", dotClass: "bg-secondary" },
  { key: "completed", label: "Terminée", dotClass: "bg-emerald-600" },
  { key: "cancelled", label: "Annulée", dotClass: "bg-slate-400" },
];

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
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

interface InnerScheduleXMountProps {
  events: CalendarEventExternal[];
  selectedDate: ReturnType<typeof pickInitialSelectedDate>;
  defaultView: "week" | "month-grid" | "day" | "month-agenda" | "list";
  resolvedTheme: ResolvedTheme;
  compact: boolean;
  onEventClick: (eventId: string) => void;
}

function InnerScheduleXMount({
  events,
  selectedDate,
  defaultView,
  resolvedTheme,
  compact,
  onEventClick,
}: InnerScheduleXMountProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onEventClickRef = useRef(onEventClick);

  useEffect(() => {
    onEventClickRef.current = onEventClick;
  }, [onEventClick]);

  const gridHeight = compact ? 1080 : 1320;

  const calendarApp = useNextCalendarApp({
    views: [
      createViewWeek(),
      createViewMonthGrid(),
      createViewDay(),
      createViewMonthAgenda(),
      createViewList(),
    ],
    defaultView,
    selectedDate,
    firstDayOfWeek: 1,
    locale: "fr-FR",
    timezone: DEFAULT_CALENDAR_TIMEZONE,
    isDark: resolvedTheme === "dark",
    calendars: SESSION_CALENDARS,
    weekOptions: {
      gridHeight,
      nDays: 7,
      eventWidth: 95,
    },
    events,
    callbacks: {
      onEventClick(calendarEvent) {
        onEventClickRef.current(String(calendarEvent.id));
      },
    },
  });

  useEffect(() => {
    calendarApp?.events.set(events);
  }, [calendarApp, events]);

  useEffect(() => {
    calendarApp?.setTheme(resolvedTheme);
  }, [calendarApp, resolvedTheme]);

  useEffect(() => {
    if (!calendarApp || !containerRef.current) return;
    const timer = window.setTimeout(() => {
      const scrollEl = containerRef.current?.querySelector(
        ".sx__view-container"
      );
      if (scrollEl instanceof HTMLElement && scrollEl.scrollTop === 0) {
        scrollEl.scrollTop = Math.round((8 / 24) * gridHeight);
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [calendarApp, gridHeight]);

  return (
    <div
      ref={containerRef}
      className={
        compact
          ? "sx-calendar-compact rounded-2xl border border-border bg-card overflow-hidden"
          : "rounded-2xl border border-border bg-card overflow-hidden"
      }
    >
      <ScheduleXCalendar calendarApp={calendarApp} />
    </div>
  );
}

export function SessionsScheduleCalendar({
  sessions,
  slots = [],
  viewerRole,
  defaultView = "week",
  compact = false,
  onSelectSlot,
}: SessionsScheduleCalendarProps) {
  const resolvedTheme = useSyncExternalStore(
    subscribeTheme,
    getResolvedThemeSnapshot,
    getServerThemeSnapshot
  );

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const sessionEvents = useMemo(
    () =>
      mapSessionsToScheduleXEvents(
        sessions,
        viewerRole,
        DEFAULT_CALENDAR_TIMEZONE
      ),
    [sessions, viewerRole]
  );

  const slotEvents = useMemo(
    () =>
      slots.length > 0
        ? mapAvailabilitySlotsToScheduleXEvents(slots, DEFAULT_CALENDAR_TIMEZONE, {
            bookedSessions: sessions,
          })
        : [],
    [slots, sessions]
  );

  const calendarEvents = useMemo(
    () => [...sessionEvents, ...slotEvents],
    [sessionEvents, slotEvents]
  );

  const initialSelectedDate = useMemo(
    () => pickInitialSelectedDate(calendarEvents, DEFAULT_CALENDAR_TIMEZONE),
    [calendarEvents]
  );

  function handleCalendarEventClick(eventId: string) {
    setSelectedEventId(eventId);
    const parsedSlot = parseSlotEventId(eventId);
    if (parsedSlot && onSelectSlot) {
      const foundSlot = slots.find(
        (s) => sanitizeScheduleXEventId(s.id) === parsedSlot.slotId
      );
      if (foundSlot) {
        onSelectSlot(foundSlot, parsedSlot.dateYmd);
      }
    }
  }

  const parsedSelectedSlotRef = selectedEventId
    ? parseSlotEventId(selectedEventId)
    : null;

  const selectedSlot = useMemo(() => {
    if (!parsedSelectedSlotRef) return null;
    const found = slots.find(
      (s) => sanitizeScheduleXEventId(s.id) === parsedSelectedSlotRef.slotId
    );
    if (!found) return null;
    return { slot: found, dateYmd: parsedSelectedSlotRef.dateYmd };
  }, [parsedSelectedSlotRef, slots]);

  const selectedSession = useMemo(
    () =>
      selectedEventId && !parsedSelectedSlotRef
        ? sessions.find(
            (session) =>
              sanitizeScheduleXEventId(session.id) === selectedEventId
          ) ?? null
        : null,
    [sessions, selectedEventId, parsedSelectedSlotRef]
  );

  const safeSelectedMeetingUrl = selectedSession
    ? sanitizeExternalUrl(selectedSession.meetingUrl)
    : null;
  const safeSelectedImageUrl = selectedSession
    ? sanitizeExternalUrl(selectedSession.imageUrl)
    : null;

  const mentorDisplayName = selectedSession
    ? selectedSession.mentor
      ? `${selectedSession.mentor.prenom} ${selectedSession.mentor.nom}`.trim()
      : selectedSession.mentorName?.trim() || "Mentor ACCEENT"
    : "";
  const menteeDisplayName = selectedSession
    ? selectedSession.mentee
      ? `${selectedSession.mentee.prenom} ${selectedSession.mentee.nom}`.trim()
      : selectedSession.menteeName?.trim() || "Bénéficiaire"
    : "";

  const selectedBadge = selectedSession
    ? STATUS_LABELS[selectedSession.status] ?? STATUS_LABELS.SCHEDULED
    : null;

  const activeSlotsCount = slots.filter((s) => s.isActive).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarDays className="h-4 w-4 text-primary shrink-0" />
          <span>
            {sessionEvents.length > 0 && activeSlotsCount > 0
              ? `${sessionEvents.length} séance(s) et ${activeSlotsCount} créneau(x) disponible(s)`
              : sessionEvents.length === 0 && activeSlotsCount > 0
                ? `${activeSlotsCount} créneau(x) disponible(s) — cliquez sur une plage pour la choisir`
                : `${sessionEvents.length} séance${
                    sessionEvents.length > 1 ? "s" : ""
                  } au calendrier — cliquez sur un créneau pour voir les détails`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          {slots.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
              <span>Créneau disponible</span>
            </span>
          )}
          {sessions.length > 0 &&
            STATUS_LEGEND.map((item) => (
              <span key={item.key} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${item.dotClass}`} />
                <span>{item.label}</span>
              </span>
            ))}
        </div>
      </div>

      <InnerScheduleXMount
        key={`${initialSelectedDate.toString()}:${defaultView}`}
        events={calendarEvents}
        selectedDate={initialSelectedDate}
        defaultView={defaultView}
        resolvedTheme={resolvedTheme}
        compact={compact}
        onEventClick={handleCalendarEventClick}
      />

      {selectedSlot && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-bold text-foreground">
                Créneau de disponibilité ouvert
              </h4>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-800 border border-teal-200">
                {selectedSlot.slot.isRecurring &&
                selectedSlot.slot.dayOfWeek !== null
                  ? `Chaque ${DAY_NAMES[selectedSlot.slot.dayOfWeek] ?? "semaine"}`
                  : "Date ponctuelle"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-teal-700" />
              <span>
                {new Date(`${selectedSlot.dateYmd}T00:00:00`).toLocaleDateString(
                  "fr-FR",
                  {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }
                )}{" "}
                · {selectedSlot.slot.startTime} – {selectedSlot.slot.endTime}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onSelectSlot && (
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  onSelectSlot(selectedSlot.slot, selectedSlot.dateYmd)
                }
                className="rounded-full text-xs"
              >
                <CalendarCheck className="h-3.5 w-3.5 mr-1.5" />
                Choisir cette date
              </Button>
            )}
            <button
              type="button"
              onClick={() => setSelectedEventId(null)}
              aria-label="Fermer les détails du créneau"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {selectedSession && selectedBadge && (
        <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-bold text-foreground">
                  {selectedSession.titre}
                </h4>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${selectedBadge.className}`}
                >
                  {selectedBadge.label}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                {viewerRole === "admin" ? (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-primary" />
                      <span>Mentor : {mentorDisplayName}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-secondary" />
                      <span>Mentoré : {menteeDisplayName}</span>
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary" />
                    <span>
                      {viewerRole === "mentor" ? "Mentoré" : "Mentor"} :{" "}
                      {viewerRole === "mentor"
                        ? menteeDisplayName
                        : mentorDisplayName}
                    </span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-secondary" />
                  <span>
                    {new Date(selectedSession.dateDebut).toLocaleString(
                      "fr-FR"
                    )}{" "}
                    –{" "}
                    {new Date(selectedSession.dateFin).toLocaleTimeString(
                      "fr-FR",
                      { hour: "2-digit", minute: "2-digit" }
                    )}
                  </span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedEventId(null)}
              aria-label="Fermer les détails de la session"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {safeSelectedImageUrl && (
            <div className="overflow-hidden rounded-xl border border-border max-w-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safeSelectedImageUrl}
                alt={selectedSession.titre}
                className="w-full max-h-40 object-cover"
              />
            </div>
          )}

          {selectedSession.notes && (
            <p className="text-xs text-muted-foreground bg-card rounded-xl border border-border px-3 py-2">
              {selectedSession.notes}
            </p>
          )}

          {safeSelectedMeetingUrl && (
            <div>
              <a
                href={safeSelectedMeetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-primary text-white hover:bg-primary/90 transition-colors"
              >
                <Video className="h-3.5 w-3.5" />
                <span>Rejoindre la visioconférence</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
