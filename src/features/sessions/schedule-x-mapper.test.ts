import { describe, it, expect } from "vitest";
import { Temporal } from "temporal-polyfill";
import {
  DEFAULT_CALENDAR_TIMEZONE,
  buildSlotEventId,
  getSessionCalendarId,
  mapAvailabilitySlotsToScheduleXEvents,
  mapMasterclassesToScheduleXEvents,
  mapSessionsToScheduleXEvents,
  parseSlotEventId,
  pickInitialSelectedDate,
} from "./schedule-x-mapper";
import type { MentorshipSessionApiItem } from "@/lib/actions/sessions";

const BASE_SESSION: MentorshipSessionApiItem = {
  id: "sess-1",
  programId: "prog-1",
  mentorId: "m-1",
  menteeId: "b-1",
  slotId: null,
  titre: "Point stratégique Business Model",
  dateDebut: "2026-11-24T10:00:00.000Z",
  dateFin: "2026-11-24T11:30:00.000Z",
  meetingUrl: "https://meet.example.com/acceent",
  notes: "Préparer le pitch deck",
  feedbackMentee: null,
  feedbackMentor: null,
  feedback: null,
  rating: null,
  status: "SCHEDULED",
  mentor: { id: "m-1", nom: "Niox", prenom: "Fatoumata" },
  mentee: { id: "b-1", nom: "Diop", prenom: "Aminata" },
  program: { id: "prog-1", titre: "Parcours EdTech" },
};

describe("schedule-x-mapper", () => {
  it("associe chaque statut de session au bon calendarId", () => {
    expect(getSessionCalendarId("SCHEDULED")).toBe("scheduled");
    expect(getSessionCalendarId("RESCHEDULED")).toBe("rescheduled");
    expect(getSessionCalendarId("COMPLETED")).toBe("completed");
    expect(getSessionCalendarId("CANCELLED")).toBe("cancelled");
    expect(getSessionCalendarId("UNKNOWN")).toBe("scheduled");
  });

  it("convertit les sessions en événements Schedule-X avec Temporal.ZonedDateTime sur Africa/Dakar", () => {
    const mentorEvents = mapSessionsToScheduleXEvents([BASE_SESSION], "mentor");
    expect(mentorEvents).toHaveLength(1);
    const ev = mentorEvents[0];
    expect(ev.id).toBe("sess-1");
    expect(ev.title).toBe("Point stratégique Business Model");
    expect(ev.calendarId).toBe("scheduled");
    expect(ev.people).toEqual(["Aminata Diop"]);
    expect(ev.location).toBe("https://meet.example.com/acceent");
    expect(ev.description).toBe("Préparer le pitch deck");
    expect(ev.start).toBeInstanceOf(Temporal.ZonedDateTime);
    expect(ev.end).toBeInstanceOf(Temporal.ZonedDateTime);
    expect((ev.start as Temporal.ZonedDateTime).timeZoneId).toBe(
      DEFAULT_CALENDAR_TIMEZONE
    );

    const beneficiaryEvents = mapSessionsToScheduleXEvents(
      [{ ...BASE_SESSION, status: "RESCHEDULED" }],
      "beneficiary"
    );
    expect(beneficiaryEvents[0].calendarId).toBe("rescheduled");
    expect(beneficiaryEvents[0].people).toEqual(["Fatoumata Niox"]);

    const adminEvents = mapSessionsToScheduleXEvents([BASE_SESSION], "admin");
    expect(adminEvents[0].people).toEqual([
      "Mentor : Fatoumata Niox",
      "Mentoré : Aminata Diop",
    ]);
  });

  it("ignore les sessions ayant des dates invalides ou dateFin <= dateDebut", () => {
    const invalidSessions: MentorshipSessionApiItem[] = [
      { ...BASE_SESSION, id: "bad-date", dateDebut: "invalid-date" },
      {
        ...BASE_SESSION,
        id: "reversed",
        dateDebut: "2026-11-24T12:00:00.000Z",
        dateFin: "2026-11-24T11:00:00.000Z",
      },
      {
        ...BASE_SESSION,
        id: "equal",
        dateDebut: "2026-11-24T12:00:00.000Z",
        dateFin: "2026-11-24T12:00:00.000Z",
      },
    ];

    expect(mapSessionsToScheduleXEvents(invalidSessions, "mentor")).toEqual([]);
  });

  it("projette les créneaux de disponibilité ponctuels et récurrents vers Schedule-X", () => {
    const refDate = Temporal.PlainDate.from("2026-12-01");
    const slotEvents = mapAvailabilitySlotsToScheduleXEvents(
      [
        {
          id: "slot-once",
          isRecurring: false,
          dayOfWeek: null,
          specificDate: "2026-12-03T00:00:00.000Z",
          startTime: "14:00",
          endTime: "15:00",
          isActive: true,
        },
        {
          id: "slot-mon",
          isRecurring: true,
          dayOfWeek: 1, // Lundi
          specificDate: null,
          startTime: "09:00",
          endTime: "10:00",
          isActive: true,
        },
        {
          id: "slot-paused",
          isRecurring: true,
          dayOfWeek: 2,
          specificDate: null,
          startTime: "09:00",
          endTime: "10:00",
          isActive: false,
        },
      ],
      DEFAULT_CALENDAR_TIMEZONE,
      {
        referencePlainDate: refDate,
        weeksBefore: 0,
        weeksAfter: 2,
      }
    );

    expect(slotEvents.length).toBeGreaterThanOrEqual(3);
    expect(slotEvents[0].calendarId).toBe("availability");
    for (const ev of slotEvents) {
      expect(String(ev.id)).toMatch(/^[a-zA-Z0-9_-]+$/);
    }
    const generatedId = buildSlotEventId(
      "a8158718-d063-4742-9374-83e3ece8be89",
      "2026-11-23"
    );
    expect(generatedId).toBe(
      "slot__a8158718-d063-4742-9374-83e3ece8be89__2026-11-23"
    );
    expect(generatedId).toMatch(/^[a-zA-Z0-9_-]+$/);
    expect(parseSlotEventId(generatedId)).toEqual({
      slotId: "a8158718-d063-4742-9374-83e3ece8be89",
      dateYmd: "2026-11-23",
    });
    expect(parseSlotEventId("slot__slot-once__2026-12-03")).toEqual({
      slotId: "slot-once",
      dateYmd: "2026-12-03",
    });
  });

  it("convertit les masterclasses et positionne la date initiale sur la prochaine planification", () => {
    const mcEvents = mapMasterclassesToScheduleXEvents(
      [
        {
          id: "mc-1",
          titre: "Levée de fonds Seed",
          intervenant: "Kofi Mensah",
          categorie: "Finance",
          description: "Structurer son tour de table",
          dateSession: "2026-12-18T15:00:00.000Z",
          duree: 90,
          statut: "UPCOMING",
        },
      ],
      DEFAULT_CALENDAR_TIMEZONE,
      ["mc-1"]
    );

    expect(mcEvents).toHaveLength(1);
    expect(mcEvents[0].calendarId).toBe("registered");
    expect(mcEvents[0].people).toEqual(["Kofi Mensah"]);

    const selected = pickInitialSelectedDate(
      mcEvents,
      DEFAULT_CALENDAR_TIMEZONE,
      Temporal.PlainDate.from("2026-12-01")
    );
    expect(selected.toString()).toBe("2026-12-18");
  });
});
