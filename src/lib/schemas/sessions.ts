import { z } from "zod";
import {
  isoDateStringField,
  nullableSafeHttpUrlField,
  optionalSafeHttpUrlField,
} from "./common";

export const HHMM_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const createSlotSchema = z
  .object({
    dayOfWeek: z
      .number()
      .int("Jour invalide.")
      .min(0, "Jour invalide.")
      .max(6, "Jour invalide.")
      .optional(),
    startTime: z
      .string({ message: "Veuillez indiquer l'heure de début." })
      .regex(HHMM_TIME_REGEX, "Format d'heure de début invalide (HH:mm)."),
    endTime: z
      .string({ message: "Veuillez indiquer l'heure de fin." })
      .regex(HHMM_TIME_REGEX, "Format d'heure de fin invalide (HH:mm)."),
    specificDate: isoDateStringField(
      "Veuillez choisir une date valide pour ce créneau ponctuel."
    ).optional(),
    isRecurring: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({
        code: "custom",
        message: "L'heure de fin doit être postérieure à l'heure de début.",
        path: ["endTime"],
      });
    }

    if (data.isRecurring && data.dayOfWeek === undefined) {
      ctx.addIssue({
        code: "custom",
        message: "Veuillez sélectionner un jour de la semaine.",
        path: ["dayOfWeek"],
      });
    }

    if (!data.isRecurring && !data.specificDate) {
      ctx.addIssue({
        code: "custom",
        message: "Veuillez sélectionner une date pour ce créneau ponctuel.",
        path: ["specificDate"],
      });
    }
  });

export const updateSlotSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6).optional(),
    startTime: z
      .string()
      .regex(HHMM_TIME_REGEX, "Format d'heure de début invalide (HH:mm).")
      .optional(),
    endTime: z
      .string()
      .regex(HHMM_TIME_REGEX, "Format d'heure de fin invalide (HH:mm).")
      .optional(),
    specificDate: isoDateStringField("Date du créneau invalide.").optional(),
    isRecurring: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) =>
      !data.startTime || !data.endTime || data.endTime > data.startTime,
    {
      message: "L'heure de fin doit être postérieure à l'heure de début.",
      path: ["endTime"],
    }
  );

export const bookSessionSchema = z
  .object({
    mentorId: z.string().trim().min(1).max(100).optional(),
    menteeId: z.string().trim().min(1).max(100).optional(),
    programId: z.string().trim().min(1).max(100).optional(),
    slotId: z.string().trim().min(1).max(100).optional(),
    titre: z
      .string({ message: "Veuillez indiquer le sujet de la session." })
      .trim()
      .min(2, "Le titre de la session doit contenir au moins 2 caractères.")
      .max(200, "Le titre ne doit pas dépasser 200 caractères."),
    dateDebut: isoDateStringField("Date et heure de début invalides."),
    dateFin: isoDateStringField("Date et heure de fin invalides."),
    imageUrl: optionalSafeHttpUrlField("Le lien du visuel"),
    imageBase64: z
      .string()
      .max(8_000_000, "Le visuel dépasse la taille maximale autorisée (5 Mo).")
      .optional(),
    meetingUrl: optionalSafeHttpUrlField("Le lien de visioconférence"),
    notes: z
      .string()
      .trim()
      .max(2000, "Les notes ne doivent pas dépasser 2000 caractères.")
      .transform((val) => (val === "" ? undefined : val))
      .optional(),
  })
  .refine(
    (data) => Date.parse(data.dateFin) > Date.parse(data.dateDebut),
    {
      message:
        "L'heure de fin doit être strictement postérieure à l'heure de début.",
      path: ["dateFin"],
    }
  );

export const rescheduleSessionSchema = z
  .object({
    dateDebut: isoDateStringField("Nouvelle date de début invalide."),
    dateFin: isoDateStringField("Nouvelle date de fin invalide."),
    imageUrl: nullableSafeHttpUrlField("Le lien du visuel"),
    imageBase64: z
      .string()
      .max(8_000_000, "Le visuel dépasse la taille maximale autorisée (5 Mo).")
      .optional(),
    meetingUrl: optionalSafeHttpUrlField("Le lien de visioconférence"),
    notes: z
      .string()
      .trim()
      .max(2000, "Les notes ne doivent pas dépasser 2000 caractères.")
      .transform((val) => (val === "" ? undefined : val))
      .optional(),
  })
  .refine(
    (data) => Date.parse(data.dateFin) > Date.parse(data.dateDebut),
    {
      message:
        "L'heure de fin doit être strictement postérieure à l'heure de début.",
      path: ["dateFin"],
    }
  );

export const completeSessionSchema = z.object({
  notes: z
    .string()
    .trim()
    .max(3000, "Le compte-rendu ne doit pas dépasser 3000 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
});

export const sessionFeedbackSchema = z
  .object({
    rating: z
      .number()
      .int("La note doit être un nombre entier.")
      .min(1, "La note minimale est de 1 sur 5.")
      .max(5, "La note maximale est de 5 sur 5.")
      .optional(),
    feedback: z
      .string()
      .trim()
      .max(2000, "Votre commentaire ne doit pas dépasser 2000 caractères.")
      .transform((val) => (val === "" ? undefined : val))
      .optional(),
  })
  .refine(
    (data) => data.rating !== undefined || Boolean(data.feedback),
    {
      message: "Veuillez attribuer une note ou écrire un commentaire.",
      path: ["rating"],
    }
  );

export const sessionVisualSchema = z
  .object({
    imageUrl: nullableSafeHttpUrlField("Le lien du visuel"),
    imageBase64: z
      .string()
      .max(8_000_000, "Le visuel dépasse la taille maximale autorisée (5 Mo).")
      .optional(),
  })
  .refine(
    (data) => data.imageUrl !== undefined || Boolean(data.imageBase64),
    {
      message: "Veuillez fournir un visuel ou un lien d'image valide.",
    }
  );
