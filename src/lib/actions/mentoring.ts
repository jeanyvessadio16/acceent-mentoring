"use server";

import { revalidatePath } from "next/cache";
import { apiRequest } from "@/lib/api/server-client";
import { entityIdField, getFirstZodError } from "@/lib/schemas/common";
import {
  createGoalSchema,
  createMentorshipRequestSchema,
  createProgramCommentSchema,
  createResourceSchema,
  createTaskSchema,
  matchingFilterSchema,
  mentorSearchFilterSchema,
  respondMentorshipRequestSchema,
  updateGoalSchema,
  updateProgramSchema,
  updateTaskSchema,
} from "@/lib/schemas/mentoring";

export interface MentorSearchFilter {
  search?: string;
  expertise?: string;
  secteur?: string;
  pays?: string;
  ville?: string;
  langue?: string;
  typesMentoring?: "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | "";
  minExperience?: number;
  disponibilite?: string;
  page?: number;
  limit?: number;
}

export interface MentorSearchUserRef {
  id: string;
  nom: string;
  prenom: string;
  pays: string | null;
  profile?: {
    ville?: string | null;
  } | null;
}

export interface MentorSearchResultItem {
  id: string;
  userId: string;
  fonction: string;
  organisation: string | null;
  anneesExperience: number;
  expertises: string[];
  secteurs: string[];
  langues: string[];
  publicsAccompagnes?: string[];
  typesMentoring: string;
  disponibilites: string | null;
  biographie: string | null;
  photoUrl: string | null;
  linkedinUrl?: string | null;
  isAvailable: boolean;
  user?: MentorSearchUserRef | null;
  nom?: string;
  prenom?: string;
  pays?: string;
  ville?: string | null;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateMentorshipRequestInput {
  mentorId: string;
  objectif: string;
  problematique: string;
  duree: string;
  frequence: string;
  format: string;
  message: string;
}

export interface MentorshipRequestParticipant {
  id: string;
  nom: string;
  prenom: string;
  pays?: string | null;
  email?: string;
}

export interface MentorshipRequestApiItem {
  id: string;
  menteeId: string;
  mentorId: string;
  objectif: string;
  problematique: string;
  duree: string;
  frequence: string;
  format: string;
  message: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED" | string;
  responseMessage: string | null;
  respondedAt: string | null;
  createdAt: string;
  mentor?: MentorshipRequestParticipant | null;
  mentee?: MentorshipRequestParticipant | null;
  program?: {
    id: string;
    titre: string;
    status: string;
  } | null;
}

export interface MentorshipGoalApiItem {
  id: string;
  programId: string;
  titre: string;
  description: string | null;
  indicateurs: string | null;
  echeance: string | null;
  isCompleted: boolean;
  createdAt: string;
}

export interface MentorshipTaskApiItem {
  id: string;
  programId: string;
  goalId: string | null;
  titre: string;
  description: string | null;
  echeance: string | null;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | string;
  createdAt: string;
}

export interface MentorshipResourceApiItem {
  id: string;
  programId: string;
  titre: string;
  type: "DOCUMENT" | "LINK" | "VIDEO" | string;
  url: string;
  uploadedBy: string;
  createdAt: string;
}

export interface MentorshipCommentApiItem {
  id: string;
  programId: string;
  goalId: string | null;
  taskId: string | null;
  authorId: string;
  content: string;
  createdAt: string;
  author?: {
    id: string;
    nom: string;
    prenom: string;
    role: string;
  } | null;
}

export interface MentorshipProgramSessionSummary {
  id: string;
  titre: string;
  dateDebut: string;
  dateFin: string;
  meetingUrl: string | null;
  status: string;
}

export interface MentorshipProgramApiItem {
  id: string;
  requestId: string;
  mentorId: string;
  menteeId: string;
  titre: string;
  description: string | null;
  status: "ACTIVE" | "COMPLETED" | "PAUSED" | "CANCELLED" | string;
  progression: number;
  startDate: string;
  endDate: string | null;
  updatedAt?: string;
  mentor?: MentorshipRequestParticipant | null;
  mentee?: MentorshipRequestParticipant | null;
  _count?: {
    goals: number;
    tasks: number;
    resources: number;
    comments?: number;
    sessions: number;
  };
}

export interface MentorshipProgramDetailApiItem extends MentorshipProgramApiItem {
  goals: MentorshipGoalApiItem[];
  tasks: MentorshipTaskApiItem[];
  resources: MentorshipResourceApiItem[];
  comments?: MentorshipCommentApiItem[];
  sessions: MentorshipProgramSessionSummary[];
}

export interface MatchingRecommendationApiItem {
  mentorId: string;
  mentorProfileId: string;
  nom: string;
  prenom: string;
  email?: string;
  photoUrl: string | null;
  pays?: string | null;
  ville?: string | null;
  fonction: string;
  organisation: string;
  anneesExperience: number;
  expertises: string[];
  secteurs: string[];
  langues: string[];
  typesMentoring: string;
  scoreTotal: number;
  detailsScores?: {
    expertiseScore: number;
    objectiveScore: number;
    sectorScore: number;
    availabilityScore: number;
    languageScore: number;
    formatScore: number;
  };
  justification: string;
}

export async function getMatchingRecommendationsAction(filter?: {
  minScore?: number;
  secteur?: string;
  langue?: string;
  typesMentoring?: "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | "";
}): Promise<{
  ok: boolean;
  data: MatchingRecommendationApiItem[];
  error?: string;
}> {
  if (filter) {
    const parsed = matchingFilterSchema.safeParse(filter);
    if (!parsed.success) {
      return {
        ok: false,
        data: [],
        error: getFirstZodError(parsed.error, "Filtres invalides."),
      };
    }
  }

  const res = await apiRequest<MatchingRecommendationApiItem[]>(
    "/matching/recommendations",
    {
      query: {
        minScore:
          typeof filter?.minScore === "number" && filter.minScore > 0
            ? filter.minScore
            : undefined,
        secteur: filter?.secteur?.trim() || undefined,
        langue: filter?.langue?.trim() || undefined,
        typesMentoring: filter?.typesMentoring || undefined,
      },
    }
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: [],
      error: res.error ?? "Impossible de charger vos recommandations de mentors.",
    };
  }

  return { ok: true, data: res.data };
}

export async function recalculateMatchingAction(): Promise<{
  ok: boolean;
  data: MatchingRecommendationApiItem[];
  error?: string;
}> {
  const res = await apiRequest<MatchingRecommendationApiItem[]>(
    "/matching/recalculate",
    {
      method: "POST",
    }
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: [],
      error: res.error ?? "Impossible de recalculer le matching.",
    };
  }

  revalidatePath("/dashboard/beneficiaire");
  return { ok: true, data: res.data };
}

export async function searchMentorsApiAction(filter: MentorSearchFilter): Promise<{
  ok: boolean;
  data: MentorSearchResultItem[];
  meta: PaginatedMeta;
  error?: string;
}> {
  const parsed = mentorSearchFilterSchema.safeParse(filter);
  if (!parsed.success) {
    return {
      ok: false,
      data: [],
      meta: { total: 0, page: 1, limit: 24, totalPages: 1 },
      error: getFirstZodError(parsed.error, "Critères de recherche invalides."),
    };
  }

  const res = await apiRequest<{
    data: MentorSearchResultItem[];
    meta: PaginatedMeta;
  }>("/mentors", {
    auth: false,
    query: {
      search: filter.search?.trim() || undefined,
      expertise: filter.expertise?.trim() || undefined,
      secteur: filter.secteur?.trim() || undefined,
      pays: filter.pays?.trim() || undefined,
      ville: filter.ville?.trim() || undefined,
      langue: filter.langue?.trim() || undefined,
      typesMentoring: filter.typesMentoring || undefined,
      minExperience:
        typeof filter.minExperience === "number" && filter.minExperience > 0
          ? filter.minExperience
          : undefined,
      disponibilite: filter.disponibilite?.trim() || undefined,
      page: Math.max(1, filter.page ?? 1),
      limit: Math.min(Math.max(1, filter.limit ?? 24), 50),
    },
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: [],
      meta: { total: 0, page: 1, limit: 24, totalPages: 1 },
      error: res.error ?? "Impossible de charger le catalogue des mentors.",
    };
  }

  return {
    ok: true,
    data: res.data.data ?? [],
    meta: res.data.meta ?? { total: 0, page: 1, limit: 24, totalPages: 1 },
  };
}

export async function createMentorshipRequestAction(
  input: CreateMentorshipRequestInput
): Promise<{
  ok: boolean;
  data?: MentorshipRequestApiItem;
  error?: string;
}> {
  const parsed = createMentorshipRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: getFirstZodError(
        parsed.error,
        "Veuillez vérifier les informations de votre demande."
      ),
    };
  }

  const res = await apiRequest<MentorshipRequestApiItem>("/mentoring/requests", {
    method: "POST",
    body: parsed.data,
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      error: res.error ?? "Impossible d'envoyer la demande de mentoring.",
    };
  }

  revalidatePath("/beneficiary/mentors");
  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/requests");
  revalidatePath("/dashboard/beneficiaire");
  revalidatePath("/dashboard/mentor");

  return { ok: true, data: res.data };
}

export async function listMentorshipRequestsAction(
  direction: "sent" | "received" | "all" = "all",
  status?: string
): Promise<{
  ok: boolean;
  data: MentorshipRequestApiItem[];
  meta: PaginatedMeta;
  error?: string;
}> {
  const res = await apiRequest<{
    data: MentorshipRequestApiItem[];
    meta: PaginatedMeta;
  }>("/mentoring/requests", {
    query: {
      direction,
      status: status && status !== "ALL" ? status : undefined,
      limit: 50,
    },
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: [],
      meta: { total: 0, page: 1, limit: 50, totalPages: 1 },
      error: res.error,
    };
  }

  return {
    ok: true,
    data: res.data.data ?? [],
    meta: res.data.meta ?? { total: 0, page: 1, limit: 50, totalPages: 1 },
  };
}

export async function respondMentorshipRequestAction(
  requestId: string,
  payload: {
    action: "ACCEPT" | "REJECT" | "CLARIFY";
    responseMessage?: string;
    programTitle?: string;
    programDescription?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = entityIdField("La demande").safeParse(requestId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = respondMentorshipRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/mentoring/requests/${encodeURIComponent(parsedId.data)}/respond`,
    {
      method: "PATCH",
      body: parsed.data,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de traiter cette demande.",
    };
  }

  revalidatePath("/mentor/requests");
  revalidatePath("/mentor/parcours");
  revalidatePath("/beneficiary/parcours");
  revalidatePath("/dashboard/mentor");
  revalidatePath("/dashboard/beneficiaire");

  return { ok: true };
}

export async function cancelMentorshipRequestAction(
  requestId: string
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = entityIdField("La demande").safeParse(requestId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const res = await apiRequest(
    `/mentoring/requests/${encodeURIComponent(parsedId.data)}/cancel`,
    {
      method: "PATCH",
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible d'annuler cette demande.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/requests");
  return { ok: true };
}

export async function listMentorshipProgramsAction(
  role: "mentor" | "mentee" | "all" = "all",
  status?: string
): Promise<{
  ok: boolean;
  data: MentorshipProgramApiItem[];
  error?: string;
}> {
  const res = await apiRequest<{
    data: MentorshipProgramApiItem[];
  }>("/mentoring/programs", {
    query: {
      role,
      status: status && status !== "ALL" ? status : undefined,
      limit: 50,
    },
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: [],
      error: res.error,
    };
  }

  return { ok: true, data: res.data.data ?? [] };
}

export async function getMentorshipProgramDetailAction(
  programId: string
): Promise<{
  ok: boolean;
  data: MentorshipProgramDetailApiItem | null;
  error?: string;
}> {
  const parsedId = entityIdField("Le parcours").safeParse(programId);
  if (!parsedId.success) {
    return { ok: false, data: null, error: getFirstZodError(parsedId.error) };
  }
  const res = await apiRequest<MentorshipProgramDetailApiItem>(
    `/mentoring/programs/${encodeURIComponent(parsedId.data)}`
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      data: null,
      error: res.error ?? "Impossible de charger le parcours.",
    };
  }

  return { ok: true, data: res.data };
}

export async function updateMentorshipProgramAction(
  programId: string,
  payload: {
    titre?: string;
    description?: string;
    status?: "ACTIVE" | "COMPLETED" | "PAUSED" | "CANCELLED";
    endDate?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = entityIdField("Le parcours").safeParse(programId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = updateProgramSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(parsedId.data)}`,
    {
      method: "PATCH",
      body: parsed.data,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de mettre à jour le parcours.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function createProgramGoalAction(
  programId: string,
  payload: {
    titre: string;
    description?: string;
    indicateurs?: string;
    echeance?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = entityIdField("Le parcours").safeParse(programId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = createGoalSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(parsedId.data)}/goals`,
    {
      method: "POST",
      body: parsed.data,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible d'ajouter cet objectif.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function updateProgramGoalAction(
  programId: string,
  goalId: string,
  payload: {
    titre?: string;
    description?: string;
    indicateurs?: string;
    echeance?: string;
    isCompleted?: boolean;
  }
): Promise<{ ok: boolean; error?: string }> {
  const parsedProgramId = entityIdField("Le parcours").safeParse(programId);
  if (!parsedProgramId.success) {
    return { ok: false, error: getFirstZodError(parsedProgramId.error) };
  }
  const parsedGoalId = entityIdField("L'objectif").safeParse(goalId);
  if (!parsedGoalId.success) {
    return { ok: false, error: getFirstZodError(parsedGoalId.error) };
  }
  const parsed = updateGoalSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(
      parsedProgramId.data
    )}/goals/${encodeURIComponent(parsedGoalId.data)}`,
    {
      method: "PATCH",
      body: parsed.data,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de modifier cet objectif.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function deleteProgramGoalAction(
  programId: string,
  goalId: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(programId)}/goals/${encodeURIComponent(goalId)}`,
    {
      method: "DELETE",
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de supprimer cet objectif.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function createProgramTaskAction(
  programId: string,
  payload: {
    titre: string;
    description?: string;
    goalId?: string;
    echeance?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = entityIdField("Le parcours").safeParse(programId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = createTaskSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(parsedId.data)}/tasks`,
    {
      method: "POST",
      body: parsed.data,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible d'ajouter cette action.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function updateProgramTaskAction(
  programId: string,
  taskId: string,
  payload: {
    titre?: string;
    description?: string;
    goalId?: string;
    echeance?: string;
    status?: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  }
): Promise<{ ok: boolean; error?: string }> {
  const parsedProgramId = entityIdField("Le parcours").safeParse(programId);
  if (!parsedProgramId.success) {
    return { ok: false, error: getFirstZodError(parsedProgramId.error) };
  }
  const parsedTaskId = entityIdField("La tâche").safeParse(taskId);
  if (!parsedTaskId.success) {
    return { ok: false, error: getFirstZodError(parsedTaskId.error) };
  }
  const parsed = updateTaskSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(
      parsedProgramId.data
    )}/tasks/${encodeURIComponent(parsedTaskId.data)}`,
    {
      method: "PATCH",
      body: parsed.data,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de mettre à jour cette tâche.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function deleteProgramTaskAction(
  programId: string,
  taskId: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(programId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: "DELETE",
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de supprimer cette tâche.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function createProgramResourceAction(
  programId: string,
  payload: {
    titre: string;
    type?: "DOCUMENT" | "LINK" | "VIDEO";
    url: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  const parsedId = entityIdField("Le parcours").safeParse(programId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = createResourceSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(parsedId.data)}/resources`,
    {
      method: "POST",
      body: parsed.data,
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible d'ajouter cette ressource.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function deleteProgramResourceAction(
  programId: string,
  resourceId: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(programId)}/resources/${encodeURIComponent(resourceId)}`,
    {
      method: "DELETE",
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de supprimer cette ressource.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}

export async function createProgramCommentAction(
  programId: string,
  payload: {
    content: string;
    goalId?: string;
    taskId?: string;
  }
): Promise<{
  ok: boolean;
  data?: MentorshipCommentApiItem;
  error?: string;
}> {
  const parsedId = entityIdField("Le parcours").safeParse(programId);
  if (!parsedId.success) {
    return { ok: false, error: getFirstZodError(parsedId.error) };
  }
  const parsed = createProgramCommentSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: getFirstZodError(parsed.error) };
  }

  const res = await apiRequest<MentorshipCommentApiItem>(
    `/mentoring/programs/${encodeURIComponent(parsedId.data)}/comments`,
    {
      method: "POST",
      body: parsed.data,
    }
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      error: res.error ?? "Impossible d'envoyer ce commentaire.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true, data: res.data };
}

export async function deleteProgramCommentAction(
  programId: string,
  commentId: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiRequest(
    `/mentoring/programs/${encodeURIComponent(programId)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: "DELETE",
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de supprimer ce commentaire.",
    };
  }

  revalidatePath("/beneficiary/parcours");
  revalidatePath("/mentor/parcours");
  return { ok: true };
}
