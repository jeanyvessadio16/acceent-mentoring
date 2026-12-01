"use server";

import { revalidatePath } from "next/cache";
import { apiRequest } from "@/lib/api/server-client";
import { entityIdField, getFirstZodError } from "@/lib/schemas/common";
import {
  bookSessionSchema,
  completeSessionSchema,
  createSlotSchema,
  rescheduleSessionSchema,
  sessionFeedbackSchema,
  sessionVisualSchema,
  updateSlotSchema,
} from "@/lib/schemas/sessions";

export interface AvailabilitySlotApiItem {
  id: string;
  mentorId: string;
  dayOfWeek: number | null;
  startTime: string;
  endTime: string;
  specificDate: string | null;
  isRecurring: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface SessionParticipantRef {
  id: string;
  nom: string;
  prenom: string;
}

export interface MentorshipSessionApiItem {
  id: string;
  programId: string | null;
  mentorId: string;
  menteeId: string;
  slotId: string | null;
  titre: string;
  dateDebut: string;
  dateFin: string;
  imageUrl?: string | null;
  meetingUrl: string | null;
  googleEventId?: string | null;
  googleEventHtmlLink?: string | null;
  notes: string | null;
  feedbackMentee?: string | null;
  feedbackMentor?: string | null;
  feedback?: string | null;
  rating: number | null;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "RESCHEDULED" | string;
  createdAt?: string;
  mentor?: SessionParticipantRef | null;
  mentee?: SessionParticipantRef | null;
  program?: {
    id: string;
    titre: string;
  } | null;
}

function revalidateSessionPaths() {
  revalidatePath("/mentor/calendar");
  revalidatePath("/mentor/parcours");
  revalidatePath("/expert/sessions");
  revalidatePath("/beneficiary/sessions");
  revalidatePath("/beneficiary/parcours");
  revalidatePath("/dashboard/mentor");
  revalidatePath("/dashboard/expert");
  revalidatePath("/dashboard/beneficiaire");
}

export async function getMySlotsAction(): Promise<{
  ok: boolean;
  data: AvailabilitySlotApiItem[];
  error?: string;
}> {
  const res = await apiRequest<AvailabilitySlotApiItem[]>("/sessions/slots/me");
  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: [],
      error: res.error ?? "Impossible de charger vos créneaux.",
    };
  }
  return { ok: true, data: res.data };
}

export async function getMentorSlotsAction(mentorId: string): Promise<{
  ok: boolean;
  data: AvailabilitySlotApiItem[];
  error?: string;
}> {
  const res = await apiRequest<AvailabilitySlotApiItem[]>(
    `/sessions/slots/mentor/${encodeURIComponent(mentorId)}`,
    { auth: false }
  );
  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: [],
      error: res.error ?? "Impossible de charger les disponibilités du mentor.",
    };
  }
  return { ok: true, data: res.data };
}

export async function createSlotAction(payload: {
  dayOfWeek?: number;
  startTime: string;
  endTime: string;
  specificDate?: string;
  isRecurring?: boolean;
}): Promise<{ ok: boolean; data?: AvailabilitySlotApiItem; error?: string }> {
  const parsed = createSlotSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: getFirstZodError(parsed.error, "Créneau invalide."),
    };
  }

  const res = await apiRequest<AvailabilitySlotApiItem>("/sessions/slots", {
    method: "POST",
    body: parsed.data,
  });
  if (!res.ok || !res.data) {
    return {
      ok: false,
      error: res.error ?? "Impossible de créer ce créneau.",
    };
  }
  revalidateSessionPaths();
  return { ok: true, data: res.data };
}

export async function updateSlotAction(
  slotId: string,
  payload: {
    dayOfWeek?: number;
    startTime?: string;
    endTime?: string;
    specificDate?: string;
    isRecurring?: boolean;
    isActive?: boolean;
  }
): Promise<{ ok: boolean; data?: AvailabilitySlotApiItem; error?: string }> {
  const parsedId = entityIdField("Le créneau").safeParse(slotId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = updateSlotSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest<AvailabilitySlotApiItem>(
    `/sessions/slots/${encodeURIComponent(parsedId.data)}`,
    {
      method: "PATCH",
      body: parsed.data,
    }
  );
  if (!res.ok || !res.data) {
    return {
      ok: false,
      error: res.error ?? "Impossible de modifier ce créneau.",
    };
  }
  revalidateSessionPaths();
  return { ok: true, data: res.data };
}

export async function deleteSlotAction(
  slotId: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiRequest(
    `/sessions/slots/${encodeURIComponent(slotId)}`,
    {
      method: "DELETE",
    }
  );
  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de supprimer ce créneau.",
    };
  }
  revalidateSessionPaths();
  return { ok: true };
}

export async function listSessionsAction(params?: {
  status?: string;
  upcomingOnly?: boolean;
}): Promise<{
  ok: boolean;
  data: MentorshipSessionApiItem[];
  meta?: { total: number; page: number; limit: number; totalPages: number };
  error?: string;
}> {
  const res = await apiRequest<{
    data: MentorshipSessionApiItem[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }>("/sessions", {
    query: {
      status:
        params?.status && params.status !== "ALL" ? params.status : undefined,
      upcomingOnly: params?.upcomingOnly ? true : undefined,
      limit: 50,
    },
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: [],
      error: res.error ?? "Impossible de charger vos sessions.",
    };
  }

  return {
    ok: true,
    data: res.data.data ?? [],
    meta: res.data.meta,
  };
}

export async function bookSessionAction(payload: {
  mentorId?: string;
  menteeId?: string;
  programId?: string;
  slotId?: string;
  titre: string;
  dateDebut: string;
  dateFin: string;
  imageUrl?: string;
  imageBase64?: string;
  meetingUrl?: string;
  notes?: string;
}): Promise<{
  ok: boolean;
  data?: MentorshipSessionApiItem;
  error?: string;
}> {
  const parsed = bookSessionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: getFirstZodError(
        parsed.error,
        "Veuillez vérifier les détails de votre session."
      ),
    };
  }

  const res = await apiRequest<MentorshipSessionApiItem>("/sessions", {
    method: "POST",
    body: parsed.data,
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      error: res.error ?? "Impossible de réserver cette session.",
    };
  }

  revalidateSessionPaths();
  return { ok: true, data: res.data };
}

export async function rescheduleSessionAction(
  sessionId: string,
  payload: {
    dateDebut: string;
    dateFin: string;
    imageUrl?: string | null;
    imageBase64?: string;
    meetingUrl?: string;
    notes?: string;
  }
): Promise<{
  ok: boolean;
  data?: MentorshipSessionApiItem;
  error?: string;
}> {
  const parsedId = entityIdField("La session").safeParse(sessionId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = rescheduleSessionSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest<MentorshipSessionApiItem>(
    `/sessions/${encodeURIComponent(parsedId.data)}/reschedule`,
    {
      method: "PATCH",
      body: parsed.data,
    }
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      error: res.error ?? "Impossible de reprogrammer cette session.",
    };
  }

  revalidateSessionPaths();
  return { ok: true, data: res.data };
}

export async function cancelSessionAction(
  sessionId: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiRequest(
    `/sessions/${encodeURIComponent(sessionId)}/cancel`,
    {
      method: "PATCH",
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible d'annuler cette session.",
    };
  }

  revalidateSessionPaths();
  return { ok: true };
}

export async function completeSessionAction(
  sessionId: string,
  notes?: string
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = entityIdField("La session").safeParse(sessionId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = completeSessionSchema.safeParse({ notes });
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/sessions/${encodeURIComponent(parsedId.data)}/complete`,
    {
      method: "PATCH",
      body: parsed.data.notes ? { notes: parsed.data.notes } : {},
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de clôturer cette session.",
    };
  }

  revalidateSessionPaths();
  return { ok: true };
}

export async function submitSessionFeedbackAction(
  sessionId: string,
  payload: {
    feedback?: string;
    rating?: number;
  }
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = entityIdField("La session").safeParse(sessionId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = sessionFeedbackSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/sessions/${encodeURIComponent(parsedId.data)}/feedback`,
    {
      method: "PATCH",
      body: parsed.data,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible d'enregistrer votre évaluation.",
    };
  }

  revalidateSessionPaths();
  return { ok: true };
}

export async function updateSessionVisualAction(
  sessionId: string,
  payload: {
    imageUrl?: string | null;
    imageBase64?: string;
  }
): Promise<{
  ok: boolean;
  data?: MentorshipSessionApiItem;
  error?: string;
}> {
  const parsedId = entityIdField("La session").safeParse(sessionId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = sessionVisualSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest<MentorshipSessionApiItem>(
    `/sessions/${encodeURIComponent(parsedId.data)}/visual`,
    {
      method: "PATCH",
      body: parsed.data,
    }
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      error: res.error ?? "Impossible de mettre à jour le visuel de la session.",
    };
  }

  revalidateSessionPaths();
  return { ok: true, data: res.data };
}
