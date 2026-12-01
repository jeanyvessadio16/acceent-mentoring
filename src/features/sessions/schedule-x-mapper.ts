import { Temporal } from "temporal-polyfill";
import type { CalendarEventExternal, CalendarType } from "@schedule-x/calendar";

export const DEFAULT_CALENDAR_TIMEZONE = "Africa/Dakar" as const;

export type SessionCalendarId =
  | "scheduled"
  | "rescheduled"
  | "completed"
  | "cancelled"
  | "availability";

export type MasterclassCalendarId =
  | "upcoming"
  | "registered"
  | "live"
  | "completed"
  | "cancelled";

export interface CalendarSessionInput {
  id: string;
  titre: string;
  dateDebut: string;
  dateFin: string;
  status: string;
  meetingUrl?: string | null;
  imageUrl?: string | null;
  notes?: string | null;
  mentor?: { id?: string; nom: string; prenom: string } | null;
  mentee?: { id?: string; nom: string; prenom: string } | null;
  mentorName?: string | null;
  menteeName?: string | null;
}

export interface CalendarAvailabilitySlotInput {
  id: string;
  dayOfWeek: number | null;
  startTime: string;
  endTime: string;
  specificDate: string | null;
  isRecurring: boolean;
  isActive: boolean;
}

export interface CalendarMasterclassInput {
  id: string;
  titre: string;
  intervenant: string;
  description?: string;
  categorie: string;
  dateSession: string;
  duree: number;
  imageUrl?: string | null;
  lienLive?: string | null;
  lienReplay?: string | null;
  statut: string;
  maxParticipants?: number | null;
  resources?: Array<{
    id: string;
    titre: string;
    type: string;
    url: string;
  }>;
}

export const SESSION_CALENDARS: Record<SessionCalendarId, CalendarType> = {
  scheduled: {
    colorName: "scheduled",
    label: "Planifiée",
    lightColors: {
      main: "#0B1026",
      container: "#E8ECF4",
      onContainer: "#0B1026",
    },
    darkColors: {
      main: "#D6A8D0",
      container: "#1A2444",
      onContainer: "#FFFFFF",
    },
  },
  rescheduled: {
    colorName: "rescheduled",
    label: "Reprogrammée",
    lightColors: {
      main: "#836182",
      container: "#F5EBF3",
      onContainer: "#0B1026",
    },
    darkColors: {
      main: "#D6A8D0",
      container: "#3B283A",
      onContainer: "#FFFFFF",
    },
  },
  completed: {
    colorName: "completed",
    label: "Terminée",
    lightColors: {
      main: "#16A36A",
      container: "#DCFCE7",
      onContainer: "#14532D",
    },
    darkColors: {
      main: "#4ADE80",
      container: "#14532D",
      onContainer: "#ECFDF5",
    },
  },
  cancelled: {
    colorName: "cancelled",
    label: "Annulée",
    lightColors: {
      main: "#45556C",
      container: "#E2E6EE",
      onContainer: "#0B1026",
    },
    darkColors: {
      main: "#B8C2D1",
      container: "#1A2444",
      onContainer: "#FFFFFF",
    },
  },
  availability: {
    colorName: "availability",
    label: "Créneau disponible",
    lightColors: {
      main: "#0D9488",
      container: "#CCFBF1",
      onContainer: "#134E4A",
    },
    darkColors: {
      main: "#2DD4BF",
      container: "#134E4A",
      onContainer: "#F0FDFA",
    },
  },
};

export const MASTERCLASS_CALENDARS: Record<MasterclassCalendarId, CalendarType> =
  {
    upcoming: {
      colorName: "upcoming",
      label: "À venir",
      lightColors: {
        main: "#0B1026",
        container: "#E8ECF4",
        onContainer: "#0B1026",
      },
      darkColors: {
        main: "#D6A8D0",
        container: "#1A2444",
        onContainer: "#FFFFFF",
      },
    },
    registered: {
      colorName: "registered",
      label: "Inscrit(e)",
      lightColors: {
        main: "#836182",
        container: "#F5EBF3",
        onContainer: "#0B1026",
      },
      darkColors: {
        main: "#D6A8D0",
        container: "#3B283A",
        onContainer: "#FFFFFF",
      },
    },
    live: {
      colorName: "live",
      label: "En direct",
      lightColors: {
        main: "#DC4545",
        container: "#FEE2E2",
        onContainer: "#7F1D1D",
      },
      darkColors: {
        main: "#F87171",
        container: "#7F1D1D",
        onContainer: "#FEF2F2",
      },
    },
    completed: {
      colorName: "completed",
      label: "Replay / Terminée",
      lightColors: {
        main: "#16A36A",
        container: "#DCFCE7",
        onContainer: "#14532D",
      },
      darkColors: {
        main: "#4ADE80",
        container: "#14532D",
        onContainer: "#ECFDF5",
      },
    },
    cancelled: {
      colorName: "cancelled",
      label: "Annulée",
      lightColors: {
        main: "#45556C",
        container: "#E2E6EE",
        onContainer: "#0B1026",
      },
      darkColors: {
        main: "#B8C2D1",
        container: "#1A2444",
        onContainer: "#FFFFFF",
      },
    },
  };

export function getSessionCalendarId(status: string): SessionCalendarId {
  switch (status) {
    case "RESCHEDULED":
      return "rescheduled";
    case "COMPLETED":
      return "completed";
    case "CANCELLED":
      return "cancelled";
    default:
      return "scheduled";
  }
}

export function getMasterclassCalendarId(
  statut: string,
  isRegistered = false
): MasterclassCalendarId {
  switch (statut) {
    case "LIVE":
      return "live";
    case "COMPLETED":
      return "completed";
    case "CANCELLED":
      return "cancelled";
    default:
      return isRegistered ? "registered" : "upcoming";
  }
}

function toZonedDateTime(
  isoValue: string,
  timezone:
    | typeof DEFAULT_CALENDAR_TIMEZONE
    | Parameters<Temporal.Instant["toZonedDateTimeISO"]>[0]
): Temporal.ZonedDateTime | null {
  if (!isoValue || typeof isoValue !== "string") {
    return null;
  }
  const timestamp = Date.parse(isoValue);
  if (!Number.isFinite(timestamp)) {
    return null;
  }
  try {
    return Temporal.Instant.fromEpochMilliseconds(timestamp).toZonedDateTimeISO(
      timezone
    );
  } catch {
    return null;
  }
}

function parseHourMinute(
  hhmm: string
): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((hhmm || "").trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }
  return { hour, minute };
}

export function sanitizeScheduleXEventId(rawId: string): string {
  return String(rawId).replace(/[^a-zA-Z0-9_-]/g, "_");
}

export function mapSessionsToScheduleXEvents(
  sessions: CalendarSessionInput[],
  viewerRole: "mentor" | "beneficiary" | "admin",
  timezone:
    | typeof DEFAULT_CALENDAR_TIMEZONE
    | string = DEFAULT_CALENDAR_TIMEZONE
): CalendarEventExternal[] {
  const events: CalendarEventExternal[] = [];

  for (const session of sessions) {
    const start = toZonedDateTime(session.dateDebut, timezone);
    const end = toZonedDateTime(session.dateFin, timezone);

    if (!start || !end) {
      continue;
    }

    if (Temporal.ZonedDateTime.compare(end, start) <= 0) {
      continue;
    }

    const mentorFullName = session.mentor
      ? `${session.mentor.prenom} ${session.mentor.nom}`.trim()
      : session.mentorName?.trim() || "Mentor ACCEENT";
    const menteeFullName = session.mentee
      ? `${session.mentee.prenom} ${session.mentee.nom}`.trim()
      : session.menteeName?.trim() || "Bénéficiaire";

    const people =
      viewerRole === "admin"
        ? [`Mentor : ${mentorFullName}`, `Mentoré : ${menteeFullName}`]
        : viewerRole === "mentor"
          ? [menteeFullName]
          : [mentorFullName];

    events.push({
      id: sanitizeScheduleXEventId(session.id),
      title: session.titre || "Session de mentoring",
      start,
      end,
      calendarId: getSessionCalendarId(session.status),
      people,
      location: session.meetingUrl || undefined,
      description: session.notes || undefined,
    });
  }

  return events;
}

export function buildSlotEventId(slotId: string, dateYmd: string): string {
  return `slot__${sanitizeScheduleXEventId(slotId)}__${sanitizeScheduleXEventId(dateYmd)}`;
}

export function parseSlotEventId(
  eventId: string
): { slotId: string; dateYmd: string } | null {
  const doubleUnderscoreMatch = /^slot__(.+)__(\d{4}-\d{2}-\d{2})$/.exec(
    eventId
  );
  if (doubleUnderscoreMatch) {
    return {
      slotId: doubleUnderscoreMatch[1],
      dateYmd: doubleUnderscoreMatch[2],
    };
  }
  if (eventId.startsWith("slot:")) {
    const parts = eventId.split(":");
    if (parts.length === 3 && parts[1] && parts[2]) {
      return { slotId: parts[1], dateYmd: parts[2] };
    }
  }
  return null;
}

export function mapAvailabilitySlotsToScheduleXEvents(
  slots: CalendarAvailabilitySlotInput[],
  timezone:
    | typeof DEFAULT_CALENDAR_TIMEZONE
    | string = DEFAULT_CALENDAR_TIMEZONE,
  options?: {
    bookedSessions?: CalendarSessionInput[];
    referencePlainDate?: Temporal.PlainDate;
    weeksBefore?: number;
    weeksAfter?: number;
  }
): CalendarEventExternal[] {
  const events: CalendarEventExternal[] = [];
  const referenceDate =
    options?.referencePlainDate ?? Temporal.Now.plainDateISO(timezone);
  const weeksBefore = options?.weeksBefore ?? 1;
  const weeksAfter = options?.weeksAfter ?? 10;

  const activeSessionRanges = (options?.bookedSessions ?? [])
    .filter((s) => s.status !== "CANCELLED")
    .map((s) => ({
      start: toZonedDateTime(s.dateDebut, timezone),
      end: toZonedDateTime(s.dateFin, timezone),
    }))
    .filter(
      (r): r is { start: Temporal.ZonedDateTime; end: Temporal.ZonedDateTime } =>
        Boolean(r.start && r.end)
    );

  function overlapsBookedSession(
    start: Temporal.ZonedDateTime,
    end: Temporal.ZonedDateTime
  ): boolean {
    return activeSessionRanges.some(
      (range) =>
        Temporal.ZonedDateTime.compare(start, range.end) < 0 &&
        Temporal.ZonedDateTime.compare(end, range.start) > 0
    );
  }

  function buildZonedSlotEvent(
    slot: CalendarAvailabilitySlotInput,
    plainDate: Temporal.PlainDate,
    label: string
  ): CalendarEventExternal | null {
    const parsedStart = parseHourMinute(slot.startTime);
    const parsedEnd = parseHourMinute(slot.endTime);
    if (!parsedStart || !parsedEnd) return null;

    try {
      const start = plainDate.toZonedDateTime({
        timeZone: timezone,
        plainTime: new Temporal.PlainTime(
          parsedStart.hour,
          parsedStart.minute
        ),
      });
      const end = plainDate.toZonedDateTime({
        timeZone: timezone,
        plainTime: new Temporal.PlainTime(parsedEnd.hour, parsedEnd.minute),
      });

      if (Temporal.ZonedDateTime.compare(end, start) <= 0) {
        return null;
      }

      if (overlapsBookedSession(start, end)) {
        return null;
      }

      const dateYmd = plainDate.toString();
      return {
        id: buildSlotEventId(slot.id, dateYmd),
        title: label,
        start,
        end,
        calendarId: "availability",
        description: `${slot.startTime} – ${slot.endTime}`,
      };
    } catch {
      return null;
    }
  }

  const windowStart = referenceDate.subtract({ days: weeksBefore * 7 });
  const totalDays = (weeksBefore + weeksAfter) * 7;

  for (const slot of slots) {
    if (!slot.isActive) continue;

    if (!slot.isRecurring && slot.specificDate) {
      const dateStr = slot.specificDate.slice(0, 10);
      try {
        const plainDate = Temporal.PlainDate.from(dateStr);
        const ev = buildZonedSlotEvent(
          slot,
          plainDate,
          "Créneau disponible (ponctuel)"
        );
        if (ev) events.push(ev);
      } catch {
        continue;
      }
    } else if (
      slot.isRecurring &&
      typeof slot.dayOfWeek === "number" &&
      slot.dayOfWeek >= 0 &&
      slot.dayOfWeek <= 6
    ) {
      const targetIsoDay = slot.dayOfWeek === 0 ? 7 : slot.dayOfWeek;
      const offsetToFirst = (targetIsoDay - windowStart.dayOfWeek + 7) % 7;

      for (let dayOffset = offsetToFirst; dayOffset <= totalDays; dayOffset += 7) {
        const occurrenceDate = windowStart.add({ days: dayOffset });
        const ev = buildZonedSlotEvent(
          slot,
          occurrenceDate,
          "Créneau disponible"
        );
        if (ev) events.push(ev);
      }
    }
  }

  return events;
}

export function mapMasterclassesToScheduleXEvents(
  masterclasses: CalendarMasterclassInput[],
  timezone:
    | typeof DEFAULT_CALENDAR_TIMEZONE
    | string = DEFAULT_CALENDAR_TIMEZONE,
  registeredIds: string[] = []
): CalendarEventExternal[] {
  const registeredSet = new Set(registeredIds);
  const events: CalendarEventExternal[] = [];

  for (const mc of masterclasses) {
    const start = toZonedDateTime(mc.dateSession, timezone);
    if (!start) continue;

    const durationMinutes = Math.max(15, Number(mc.duree) || 60);
    const end = start.add({ minutes: durationMinutes });

    events.push({
      id: sanitizeScheduleXEventId(mc.id),
      title: mc.titre || "Masterclass ACCEENT",
      start,
      end,
      calendarId: getMasterclassCalendarId(
        mc.statut,
        registeredSet.has(mc.id)
      ),
      people: mc.intervenant ? [mc.intervenant] : undefined,
      location: mc.categorie || undefined,
      description: mc.description || undefined,
    });
  }

  return events;
}

function extractEventPlainDate(
  eventStart: CalendarEventExternal["start"]
): Temporal.PlainDate | null {
  if (eventStart instanceof Temporal.ZonedDateTime) {
    return eventStart.toPlainDate();
  }
  if (eventStart instanceof Temporal.PlainDate) {
    return eventStart;
  }
  return null;
}

/**
 * Sélectionne la date initiale du calendrier Schedule-X :
 * - Garde aujourd'hui s'il existe au moins un événement durant la semaine courante,
 * - Sinon se positionne sur le prochain événement planifié à venir,
 * - Sinon sur l'événement passé le plus récent.
 */
export function pickInitialSelectedDate(
  events: CalendarEventExternal[],
  timezone:
    | typeof DEFAULT_CALENDAR_TIMEZONE
    | string = DEFAULT_CALENDAR_TIMEZONE,
  nowPlainDate?: Temporal.PlainDate
): Temporal.PlainDate {
  const today = nowPlainDate ?? Temporal.Now.plainDateISO(timezone);
  if (events.length === 0) {
    return today;
  }

  const dates = events
    .map((ev) => extractEventPlainDate(ev.start))
    .filter((d): d is Temporal.PlainDate => d !== null)
    .sort(Temporal.PlainDate.compare);

  if (dates.length === 0) {
    return today;
  }

  const weekStart = today.subtract({ days: today.dayOfWeek - 1 });
  const weekEnd = weekStart.add({ days: 6 });

  const hasEventThisWeek = dates.some(
    (d) =>
      Temporal.PlainDate.compare(d, weekStart) >= 0 &&
      Temporal.PlainDate.compare(d, weekEnd) <= 0
  );
  if (hasEventThisWeek) {
    return today;
  }

  const nextUpcoming = dates.find(
    (d) => Temporal.PlainDate.compare(d, today) >= 0
  );
  if (nextUpcoming) {
    return nextUpcoming;
  }

  return dates[dates.length - 1];
}
