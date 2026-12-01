"use server";

import { revalidatePath } from "next/cache";
import { apiRequest } from "@/lib/api/server-client";
import { clearSessionCookies } from "@/lib/auth/session";
import {
  DEFAULT_PUBLIC_PROFILE_FIELDS,
  PUBLIC_PROFILE_FIELD_VALUES,
  PUBLIC_PROFILE_FIELDS_CATALOG,
  profilePrivacySchema,
  profileUpdateSchema,
  type PublicProfileField,
  type PublicProfileFieldCatalogItem,
} from "@/lib/schemas/profile";
import { calculateProfileCompletion } from "@/lib/utils/profile-completion";
import { validateProfilePhotoBuffer } from "@/lib/utils/avatar-upload";
import { validateCvPdfBuffer } from "@/lib/utils/cv-upload";

const VALID_PUBLIC_FIELD_SET = new Set<string>(PUBLIC_PROFILE_FIELD_VALUES);

function sanitizePublicFieldsList(
  fields?: readonly string[] | null
): PublicProfileField[] {
  if (!Array.isArray(fields)) {
    return [...DEFAULT_PUBLIC_PROFILE_FIELDS];
  }
  const seen = new Set<PublicProfileField>();
  for (const item of fields) {
    if (VALID_PUBLIC_FIELD_SET.has(item)) {
      seen.add(item as PublicProfileField);
    }
  }
  return PUBLIC_PROFILE_FIELDS_CATALOG.map((c) => c.field).filter((f) =>
    seen.has(f)
  );
}

export interface UserFullProfile {
  id: string;
  supabaseUid: string;
  email: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  pays: string;
  role: string;
  statutCompte: string;
  age: number | null;
  sexe: "HOMME" | "FEMME" | null;
  milieuResidence: "RURAL" | "URBAIN" | null;
  situationHandicap: boolean;
  langue: string;
  createdAt: string;

  profileId?: string;
  photoUrl: string | null;
  ville: string | null;
  localisation: string | null;
  niveauEtude: string | null;
  secteurActivite: string | null;
  anneesExperience: number;
  competences: string[];
  centresInteret: string[];
  objectifs: string[];
  langues: string[];
  disponibilite: string | null;
  isPublic: boolean;
  publicFields: PublicProfileField[];

  mentorProfile?: {
    id: string;
    fonction: string;
    organisation: string;
    anneesExperience: number;
    expertises: string[];
    secteurs: string[];
    publicsAccompagnes: string[];
    disponibilites: string | null;
    references: string | null;
    biographie: string;
    typesMentoring: string;
    linkedinUrl: string | null;
    cvUrl?: string | null;
    signedCvUrl?: string | null;
    statutValidation: string;
    isAvailable: boolean;
  } | null;

  completionScore: number;
  missingFields: string[];
}

export type ProfileActionResult = {
  success: boolean;
  message: string;
  completionScore?: number;
  errors?: Record<string, string[]>;
};

export type PhotoUploadResult = {
  success: boolean;
  message: string;
  photoUrl?: string | null;
};

interface UsersMeApiResponse {
  id: string;
  supabaseUid?: string | null;
  email: string;
  prenom?: string | null;
  nom?: string | null;
  telephone?: string | null;
  pays?: string | null;
  role?: string | null;
  statutCompte?: string | null;
  age?: number | null;
  sexe?: string | null;
  milieuResidence?: string | null;
  situationHandicap?: boolean | null;
  langue?: string | null;
  createdAt: string;
  profile?: {
    id?: string;
    photoUrl?: string | null;
    ville?: string | null;
    localisation?: string | null;
    niveauEtude?: string | null;
    secteurActivite?: string | null;
    anneesExperience?: number | null;
    competences?: string[] | null;
    centresInteret?: string[] | null;
    objectifs?: string[] | null;
    langues?: string[] | null;
    disponibilite?: string | null;
    isPublic?: boolean | null;
    publicFields?: string[] | null;
  } | null;
  mentorProfile?: {
    id: string;
    fonction?: string | null;
    organisation?: string | null;
    anneesExperience?: number | null;
    expertises?: string[] | null;
    secteurs?: string[] | null;
    publicsAccompagnes?: string[] | null;
    disponibilites?: string | null;
    references?: string | null;
    biographie?: string | null;
    typesMentoring?: string | null;
    linkedinUrl?: string | null;
    cvUrl?: string | null;
    signedCvUrl?: string | null;
    statutValidation?: string | null;
    isAvailable?: boolean | null;
  } | null;
}

function revalidateAllProfilePaths() {
  revalidatePath("/beneficiary/profile");
  revalidatePath("/admin/profile");
  revalidatePath("/mentor/profile");
  revalidatePath("/expert/profile");
  revalidatePath("/partenaire/profile");
  revalidatePath("/profile");
  revalidatePath("/dashboard/beneficiaire");
  revalidatePath("/dashboard/mentor");
  revalidatePath("/dashboard/expert");
  revalidatePath("/dashboard/partenaire");
  revalidatePath("/admin/users");
  revalidatePath("/beneficiary/mentors");
}

/**
 * Server Action : Récupère le profil complet de l'utilisateur connecté via `GET /users/me`
 */
export async function getCurrentUserProfile(): Promise<UserFullProfile | null> {
  const res = await apiRequest<UsersMeApiResponse>("/users/me");
  if (!res.ok || !res.data) {
    return null;
  }

  const userRecord = res.data;
  const rawProfile = userRecord.profile;
  let rawMentor = userRecord.mentorProfile;

  if (rawMentor?.cvUrl && !rawMentor.signedCvUrl) {
    const mentorMeRes = await apiRequest<{ signedCvUrl?: string | null }>(
      "/mentors/me"
    );
    if (mentorMeRes.ok && mentorMeRes.data) {
      rawMentor = {
        ...rawMentor,
        signedCvUrl: mentorMeRes.data.signedCvUrl ?? null,
      };
    }
  }

  const { score, missing } = calculateProfileCompletion({
    prenom: userRecord.prenom,
    nom: userRecord.nom,
    telephone: userRecord.telephone,
    age: userRecord.age,
    sexe: userRecord.sexe,
    milieuResidence: userRecord.milieuResidence,
    ville: rawProfile?.ville,
    pays: userRecord.pays,
    niveauEtude: rawProfile?.niveauEtude,
    secteurActivite: rawProfile?.secteurActivite,
    competences: rawProfile?.competences,
    objectifs: rawProfile?.objectifs,
    disponibilite: rawProfile?.disponibilite,
  });

  return {
    id: userRecord.id,
    supabaseUid: userRecord.supabaseUid || userRecord.id,
    email: userRecord.email,
    prenom: userRecord.prenom || "",
    nom: userRecord.nom || "",
    telephone: userRecord.telephone || null,
    pays: userRecord.pays || "",
    role: userRecord.role || "BENEFICIAIRE",
    statutCompte: userRecord.statutCompte || "ACTIVE",
    age: userRecord.age ?? null,
    sexe: (userRecord.sexe as "HOMME" | "FEMME" | null) || null,
    milieuResidence:
      (userRecord.milieuResidence as "RURAL" | "URBAIN" | null) || null,
    situationHandicap: Boolean(userRecord.situationHandicap),
    langue: userRecord.langue || "fr",
    createdAt: userRecord.createdAt,

    profileId: rawProfile?.id,
    photoUrl: rawProfile?.photoUrl || null,
    ville: rawProfile?.ville || null,
    localisation: rawProfile?.localisation || null,
    niveauEtude: rawProfile?.niveauEtude || null,
    secteurActivite: rawProfile?.secteurActivite || null,
    anneesExperience: rawProfile?.anneesExperience ?? 0,
    competences: rawProfile?.competences || [],
    centresInteret: rawProfile?.centresInteret || [],
    objectifs: rawProfile?.objectifs || [],
    langues: rawProfile?.langues || [],
    disponibilite: rawProfile?.disponibilite || null,
    isPublic: rawProfile?.isPublic ?? true,
    publicFields: sanitizePublicFieldsList(rawProfile?.publicFields),

    mentorProfile: rawMentor
      ? {
          id: rawMentor.id,
          fonction: rawMentor.fonction || "",
          organisation: rawMentor.organisation || "",
          anneesExperience: rawMentor.anneesExperience || 0,
          expertises: rawMentor.expertises || [],
          secteurs: rawMentor.secteurs || [],
          publicsAccompagnes: rawMentor.publicsAccompagnes || [],
          disponibilites: rawMentor.disponibilites || null,
          references: rawMentor.references || null,
          biographie: rawMentor.biographie || "",
          typesMentoring: rawMentor.typesMentoring || "INDIVIDUEL",
          linkedinUrl: rawMentor.linkedinUrl || null,
          cvUrl: rawMentor.cvUrl || null,
          signedCvUrl: rawMentor.signedCvUrl || null,
          statutValidation: rawMentor.statutValidation || "PENDING",
          isAvailable: rawMentor.isAvailable ?? true,
        }
      : null,

    completionScore: score,
    missingFields: missing,
  };
}

/**
 * Server Action : Met à jour le profil via `PATCH /users/me` (et `PATCH /mentors/me` si applicable)
 */
export async function updateUserFullProfileAction(
  payload: unknown
): Promise<ProfileActionResult> {
  const parsed = profileUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: "Les données saisies comportent des erreurs.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  const userPatchRes = await apiRequest<{ role?: string }>("/users/me", {
    method: "PATCH",
    body: {
      prenom: data.firstName.trim(),
      nom: data.lastName.trim(),
      telephone: data.phone?.trim() || undefined,
      pays: data.pays.trim(),
      age: data.age ?? undefined,
      sexe: data.sexe === "HOMME" || data.sexe === "FEMME" ? data.sexe : undefined,
      milieuResidence:
        data.milieuResidence === "RURAL" || data.milieuResidence === "URBAIN"
          ? data.milieuResidence
          : undefined,
      situationHandicap: data.situationHandicap,
      photoUrl: data.photoUrl || undefined,
      ville: data.ville?.trim() || undefined,
      localisation: data.localisation?.trim() || undefined,
      niveauEtude: data.niveauEtude?.trim() || undefined,
      secteurActivite: data.secteurActivite?.trim() || undefined,
      anneesExperience: data.anneesExperience,
      competences: data.competences,
      centresInteret: data.centresInteret,
      objectifs: data.objectifs,
      langues: data.langues,
      disponibilite: data.disponibilite?.trim() || undefined,
      isPublic: data.isPublic,
      ...(data.publicFields !== undefined
        ? { publicFields: data.publicFields }
        : {}),
    },
  });

  if (!userPatchRes.ok || !userPatchRes.data) {
    return {
      success: false,
      message:
        userPatchRes.error ||
        "Échec de l'enregistrement des coordonnées utilisateur.",
    };
  }

  const role = userPatchRes.data.role;
  const hasMentorUpdates =
    data.fonction ||
    data.organisation ||
    data.biographie ||
    data.mentorExpertises !== undefined ||
    data.mentorSecteurs !== undefined ||
    data.mentorPublicsAccompagnes !== undefined ||
    data.mentorDisponibilites !== undefined ||
    data.mentorReferences !== undefined ||
    data.typesMentoring !== undefined ||
    data.linkedinUrl !== undefined;

  if ((role === "MENTOR" || role === "EXPERT") && hasMentorUpdates) {
    const mentorPayload = {
      fonction: data.fonction?.trim() || undefined,
      organisation: data.organisation?.trim() || undefined,
      anneesExperience: data.anneesExperience,
      biographie: data.biographie?.trim() || undefined,
      photoUrl: data.photoUrl || undefined,
      typesMentoring: data.typesMentoring || "INDIVIDUEL",
      linkedinUrl: data.linkedinUrl?.trim() || undefined,
      ...(data.mentorExpertises !== undefined
        ? { expertises: data.mentorExpertises }
        : {}),
      ...(data.mentorSecteurs !== undefined
        ? { secteurs: data.mentorSecteurs }
        : {}),
      ...(data.mentorPublicsAccompagnes !== undefined
        ? { publicsAccompagnes: data.mentorPublicsAccompagnes }
        : {}),
      ...(data.mentorDisponibilites !== undefined
        ? { disponibilites: data.mentorDisponibilites.trim() || undefined }
        : {}),
      ...(data.mentorReferences !== undefined
        ? { references: data.mentorReferences.trim() || undefined }
        : {}),
      langues: data.langues.length > 0 ? data.langues : undefined,
    };

    let mentorPatchRes = await apiRequest("/mentors/me", {
      method: "PATCH",
      body: mentorPayload,
    });

    if (
      !mentorPatchRes.ok &&
      mentorPatchRes.status === 404 &&
      mentorPayload.fonction &&
      mentorPayload.organisation &&
      mentorPayload.biographie
    ) {
      mentorPatchRes = await apiRequest("/mentors/apply", {
        method: "POST",
        body: {
          ...mentorPayload,
          anneesExperience: Math.max(1, Number(data.anneesExperience) || 1),
          expertises: data.mentorExpertises?.length
            ? data.mentorExpertises
            : ["Accompagnement"],
          secteurs: data.mentorSecteurs?.length
            ? data.mentorSecteurs
            : ["Général"],
          publicsAccompagnes: data.mentorPublicsAccompagnes?.length
            ? data.mentorPublicsAccompagnes
            : ["Porteurs de projet"],
          langues: data.langues.length > 0 ? data.langues : ["Français"],
        },
      });
    }

    if (!mentorPatchRes.ok) {
      return {
        success: false,
        message:
          mentorPatchRes.error ||
          "Échec de l'enregistrement de votre profil mentor.",
      };
    }
  }

  const { score } = calculateProfileCompletion({
    prenom: data.firstName,
    nom: data.lastName,
    telephone: data.phone,
    age: data.age,
    sexe: data.sexe,
    milieuResidence: data.milieuResidence,
    ville: data.ville,
    pays: data.pays,
    niveauEtude: data.niveauEtude,
    secteurActivite: data.secteurActivite,
    competences: data.competences,
    objectifs: data.objectifs,
    disponibilite: data.disponibilite,
  });

  revalidateAllProfilePaths();

  return {
    success: true,
    message: "Votre profil a été mis à jour et enregistré avec succès !",
    completionScore: score,
  };
}

/**
 * Server Action : Téléverse une photo de profil via `POST /users/me/avatar`
 */
export async function uploadProfilePhotoAction(
  formData: FormData
): Promise<PhotoUploadResult> {
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return {
      success: false,
      message: "Aucun fichier image sélectionné.",
    };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateProfilePhotoBuffer(file.size, bytes);
  if (!validation.valid) {
    return {
      success: false,
      message: validation.error,
    };
  }

  const base64Data = `data:${validation.mimeType};base64,${Buffer.from(bytes).toString("base64")}`;
  const res = await apiRequest<{ photoUrl?: string | null; message?: string }>(
    "/users/me/avatar",
    {
      method: "POST",
      body: { base64Data },
    }
  );

  if (!res.ok || !res.data) {
    return {
      success: false,
      message:
        res.error || "Échec du téléversement de l'image. Veuillez réessayer.",
    };
  }

  revalidateAllProfilePaths();

  return {
    success: true,
    photoUrl: res.data.photoUrl ?? null,
    message: res.data.message || "Photo de profil mise à jour avec succès !",
  };
}

/**
 * Server Action : Supprime la photo de profil actuelle via `DELETE /users/me/avatar`
 */
export async function deleteProfilePhotoAction(): Promise<PhotoUploadResult> {
  const res = await apiRequest<{ photoUrl?: string | null; message?: string }>(
    "/users/me/avatar",
    {
      method: "DELETE",
    }
  );

  if (!res.ok) {
    return {
      success: false,
      message: res.error || "Impossible de supprimer la photo de votre profil.",
    };
  }

  revalidateAllProfilePaths();

  return {
    success: true,
    photoUrl: null,
    message: res.data?.message || "Photo de profil supprimée.",
  };
}

export type MentorCvActionResult = {
  success: boolean;
  message: string;
  cvUrl?: string | null;
  signedCvUrl?: string | null;
};

/**
 * Server Action : Téléverse ou remplace le CV PDF d'un mentor/expert via `POST /mentors/me/cv` (F03)
 */
export async function uploadMentorCvAction(
  formData: FormData
): Promise<MentorCvActionResult> {
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return {
      success: false,
      message: "Aucun fichier PDF sélectionné.",
    };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateCvPdfBuffer(file.size, bytes);
  if (!validation.valid) {
    return {
      success: false,
      message: validation.error,
    };
  }

  const cvBase64 = `data:application/pdf;base64,${Buffer.from(bytes).toString("base64")}`;
  const res = await apiRequest<{
    cvUrl?: string | null;
    signedCvUrl?: string | null;
    message?: string;
  }>("/mentors/me/cv", {
    method: "POST",
    body: { cvBase64 },
  });

  if (!res.ok || !res.data) {
    return {
      success: false,
      message:
        res.error ||
        "Impossible de téléverser votre CV. Enregistrez d'abord vos informations de profil mentor.",
    };
  }

  revalidateAllProfilePaths();
  revalidatePath("/admin/validations");

  return {
    success: true,
    cvUrl: res.data.cvUrl ?? null,
    signedCvUrl: res.data.signedCvUrl ?? null,
    message: res.data.message || "Votre CV PDF a été enregistré avec succès.",
  };
}

/**
 * Server Action : Supprime le CV PDF du mentor/expert via `DELETE /mentors/me/cv` (F03)
 */
export async function deleteMentorCvAction(): Promise<MentorCvActionResult> {
  const res = await apiRequest<{ message?: string }>("/mentors/me/cv", {
    method: "DELETE",
  });

  if (!res.ok) {
    return {
      success: false,
      message: res.error || "Impossible de supprimer votre CV.",
    };
  }

  revalidateAllProfilePaths();
  revalidatePath("/admin/validations");

  return {
    success: true,
    cvUrl: null,
    signedCvUrl: null,
    message: res.data?.message || "Votre CV a été supprimé.",
  };
}

/**
 * Server Action : Active ou suspend la disponibilité d'un mentor (F03) via l'API NestJS
 */
export async function updateMentorAvailabilityAction(
  isAvailable: boolean
): Promise<{ success: boolean; isAvailable?: boolean; message: string }> {
  const res = await apiRequest<{ isAvailable?: boolean }>(
    "/mentors/me/availability",
    {
      method: "PATCH",
      body: { isAvailable },
    }
  );

  if (!res.ok) {
    return {
      success: false,
      message:
        res.error || "Impossible de mettre à jour votre disponibilité.",
    };
  }

  revalidateAllProfilePaths();
  revalidatePath("/mentors");
  revalidatePath("/beneficiary/mentors");

  return {
    success: true,
    isAvailable: res.data?.isAvailable ?? isAvailable,
    message: isAvailable
      ? "Votre profil est désormais visible pour recevoir de nouvelles demandes."
      : "Votre disponibilité est temporairement suspendue.",
  };
}

/**
 * Server Action : Suppression complète du compte utilisateur (RGPD - F02) via l'API NestJS
 */
export async function deleteMyAccountAction(): Promise<{
  success: boolean;
  message: string;
}> {
  const res = await apiRequest<{ message?: string }>("/users/me", {
    method: "DELETE",
  });

  if (!res.ok) {
    return {
      success: false,
      message:
        res.error || "Impossible de supprimer votre compte pour le moment.",
    };
  }

  await clearSessionCookies();
  revalidatePath("/", "layout");

  return {
    success: true,
    message:
      res.data?.message ||
      "Votre compte et vos données personnelles ont été supprimés.",
  };
}

export interface UserPrivacySettingsData {
  userId: string;
  isPublic: boolean;
  publicFields: PublicProfileField[];
  availableFields: readonly PublicProfileFieldCatalogItem[];
  alwaysPrivateFields: readonly string[];
}

/**
 * Server Action : Consulte les paramètres de confidentialité via `GET /users/me/privacy`
 */
export async function getMyPrivacySettingsAction(): Promise<UserPrivacySettingsData | null> {
  const res = await apiRequest<{
    userId: string;
    isPublic?: boolean;
    publicFields?: string[];
    availableFields?: PublicProfileFieldCatalogItem[];
    alwaysPrivateFields?: string[];
  }>("/users/me/privacy");

  if (!res.ok || !res.data) {
    return null;
  }

  return {
    userId: res.data.userId,
    isPublic: res.data.isPublic ?? true,
    publicFields: sanitizePublicFieldsList(res.data.publicFields),
    availableFields: res.data.availableFields ?? PUBLIC_PROFILE_FIELDS_CATALOG,
    alwaysPrivateFields: res.data.alwaysPrivateFields ?? [],
  };
}

/**
 * Server Action : Met à jour la visibilité publique et les champs affichés (`PATCH /users/me/privacy`)
 */
export async function updateAccountPrivacyAction(
  input:
    | boolean
    | {
        isPublic?: boolean;
        publicFields?: PublicProfileField[];
      }
): Promise<{
  success: boolean;
  isPublic?: boolean;
  publicFields?: PublicProfileField[];
  message: string;
}> {
  const rawBody = typeof input === "boolean" ? { isPublic: input } : input;
  const parsed = profilePrivacySchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message ||
        "Paramètres de confidentialité invalides.",
    };
  }

  const res = await apiRequest<{
    userId?: string;
    message?: string;
    isPublic?: boolean;
    publicFields?: string[];
    profile?: { isPublic?: boolean; publicFields?: string[] };
  }>("/users/me/privacy", {
    method: "PATCH",
    body: parsed.data,
  });

  if (!res.ok) {
    return {
      success: false,
      message:
        res.error ||
        "Impossible de mettre à jour la confidentialité de votre profil.",
    };
  }

  revalidateAllProfilePaths();
  if (res.data?.userId) {
    revalidatePath(`/profile/${res.data.userId}`);
  }

  const resolvedIsPublic =
    res.data?.isPublic ??
    res.data?.profile?.isPublic ??
    parsed.data.isPublic ??
    true;
  const rawReturnedFields =
    res.data?.publicFields ??
    res.data?.profile?.publicFields ??
    parsed.data.publicFields;

  return {
    success: true,
    isPublic: resolvedIsPublic,
    publicFields:
      rawReturnedFields !== undefined
        ? sanitizePublicFieldsList(rawReturnedFields)
        : undefined,
    message:
      parsed.data.publicFields !== undefined &&
      parsed.data.isPublic === undefined
        ? "Vos préférences d'affichage public ont été enregistrées."
        : resolvedIsPublic
          ? "Votre profil est désormais visible dans la communauté."
          : "Votre profil est désormais privé.",
  };
}

export interface PublicUserProfileData {
  id: string;
  prenom: string;
  nom: string;
  pays?: string | null;
  role: string;
  createdAt?: string;
  publicFields?: PublicProfileField[];
  photoUrl?: string | null;
  ville?: string | null;
  localisation?: string | null;
  niveauEtude?: string | null;
  secteurActivite?: string | null;
  anneesExperience?: number | null;
  competences?: string[];
  centresInteret?: string[];
  objectifs?: string[];
  langues?: string[];
  disponibilite?: string | null;
  profile?: {
    photoUrl?: string | null;
    ville?: string | null;
    localisation?: string | null;
    niveauEtude?: string | null;
    secteurActivite?: string | null;
    anneesExperience?: number | null;
    competences?: string[];
    centresInteret?: string[];
    objectifs?: string[];
    langues?: string[];
    disponibilite?: string | null;
  } | null;
  mentorProfile?: {
    id: string;
    fonction?: string | null;
    organisation?: string | null;
    anneesExperience?: number | null;
    expertises?: string[];
    secteurs?: string[];
    langues?: string[];
    disponibilites?: string | null;
    photoUrl?: string | null;
    biographie?: string | null;
    linkedinUrl?: string | null;
    isAvailable?: boolean;
  } | null;
}

/**
 * Server Action : Consulter le profil public d'un membre via `GET /users/{id}/public` (accès public)
 */
export async function getPublicUserProfileAction(userId: string): Promise<{
  status: "ok" | "private" | "not_found";
  data?: PublicUserProfileData;
}> {
  if (!userId || !/^[a-zA-Z0-9_-]{4,64}$/.test(userId)) {
    return { status: "not_found" };
  }

  const res = await apiRequest<PublicUserProfileData>(
    `/users/${encodeURIComponent(userId)}/public`,
    { auth: false }
  );

  if (res.status === 403) {
    return { status: "private" };
  }
  if (!res.ok || !res.data) {
    return { status: "not_found" };
  }

  return { status: "ok", data: res.data };
}
