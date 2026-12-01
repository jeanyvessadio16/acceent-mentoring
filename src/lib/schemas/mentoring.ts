import { z } from "zod";
import {
  entityIdField,
  isoDateStringField,
  safeHttpUrlField,
} from "./common";

export const createMentorshipRequestSchema = z.object({
  mentorId: entityIdField("Le mentor sélectionné"),
  objectif: z
    .string({ message: "Veuillez préciser votre objectif principal." })
    .trim()
    .min(5, "L'objectif principal doit contenir au moins 5 caractères.")
    .max(300, "L'objectif ne doit pas dépasser 300 caractères."),
  problematique: z
    .string({ message: "Veuillez décrire votre problématique." })
    .trim()
    .min(10, "Merci de détailler votre problématique (au moins 10 caractères).")
    .max(2000, "La problématique ne doit pas dépasser 2000 caractères."),
  duree: z
    .string({ message: "Veuillez choisir une durée souhaitée." })
    .trim()
    .min(2, "Veuillez choisir une durée souhaitée.")
    .max(100, "Durée invalide."),
  frequence: z
    .string({ message: "Veuillez choisir une fréquence." })
    .trim()
    .min(2, "Veuillez choisir une fréquence.")
    .max(100, "Fréquence invalide."),
  format: z
    .string({ message: "Veuillez choisir un format d'accompagnement." })
    .trim()
    .min(2, "Veuillez choisir un format d'accompagnement.")
    .max(50, "Format invalide."),
  message: z
    .string({ message: "Veuillez rédiger un message à l'attention du mentor." })
    .trim()
    .min(10, "Votre message de motivation doit contenir au moins 10 caractères.")
    .max(2000, "Le message ne doit pas dépasser 2000 caractères."),
});

export type CreateMentorshipRequestValidated = z.infer<
  typeof createMentorshipRequestSchema
>;

export const respondMentorshipRequestSchema = z.object({
  action: z.enum(["ACCEPT", "REJECT", "CLARIFY"], {
    message: "Décision invalide.",
  }),
  responseMessage: z
    .string()
    .trim()
    .max(2000, "La réponse ne doit pas dépasser 2000 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  programTitle: z
    .string()
    .trim()
    .max(200, "Le titre du parcours ne doit pas dépasser 200 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  programDescription: z
    .string()
    .trim()
    .max(2000, "La description du parcours ne doit pas dépasser 2000 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
});

export const updateProgramSchema = z
  .object({
    titre: z
      .string()
      .trim()
      .min(2, "Le titre du parcours doit contenir au moins 2 caractères.")
      .max(200, "Le titre ne doit pas dépasser 200 caractères.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, "La description ne doit pas dépasser 2000 caractères.")
      .optional(),
    status: z
      .enum(["ACTIVE", "COMPLETED", "PAUSED", "CANCELLED"], {
        message: "Statut du parcours invalide.",
      })
      .optional(),
    endDate: isoDateStringField("Date de fin invalide.").optional(),
  })
  .refine(
    (data) =>
      data.titre !== undefined ||
      data.description !== undefined ||
      data.status !== undefined ||
      data.endDate !== undefined,
    { message: "Aucune modification fournie pour le parcours." }
  );

export const createGoalSchema = z.object({
  titre: z
    .string({ message: "Veuillez saisir un titre d'objectif." })
    .trim()
    .min(2, "Le titre de l'objectif doit contenir au moins 2 caractères.")
    .max(250, "Le titre de l'objectif ne doit pas dépasser 250 caractères."),
  description: z
    .string()
    .trim()
    .max(2000, "La description ne doit pas dépasser 2000 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  indicateurs: z
    .string()
    .trim()
    .max(500, "Les indicateurs ne doivent pas dépasser 500 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  echeance: isoDateStringField("Date d'échéance invalide.").optional(),
});

export const updateGoalSchema = z
  .object({
    titre: z
      .string()
      .trim()
      .min(2, "Le titre de l'objectif doit contenir au moins 2 caractères.")
      .max(250, "Le titre ne doit pas dépasser 250 caractères.")
      .optional(),
    description: z.string().trim().max(2000).optional(),
    indicateurs: z.string().trim().max(500).optional(),
    echeance: isoDateStringField("Date d'échéance invalide.").optional(),
    isCompleted: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Aucune modification fournie pour l'objectif.",
  });

export const createTaskSchema = z.object({
  titre: z
    .string({ message: "Veuillez saisir le titre de l'action." })
    .trim()
    .min(2, "Le titre de la tâche doit contenir au moins 2 caractères.")
    .max(250, "Le titre de la tâche ne doit pas dépasser 250 caractères."),
  description: z
    .string()
    .trim()
    .max(2000, "La description ne doit pas dépasser 2000 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  goalId: z
    .string()
    .trim()
    .max(100)
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  echeance: isoDateStringField("Date d'échéance invalide.").optional(),
});

export const updateTaskSchema = z
  .object({
    titre: z
      .string()
      .trim()
      .min(2, "Le titre de la tâche doit contenir au moins 2 caractères.")
      .max(250, "Le titre ne doit pas dépasser 250 caractères.")
      .optional(),
    description: z.string().trim().max(2000).optional(),
    goalId: z.string().trim().max(100).optional(),
    echeance: isoDateStringField("Date d'échéance invalide.").optional(),
    status: z
      .enum(["PENDING", "IN_PROGRESS", "COMPLETED"], {
        message: "Statut de tâche invalide.",
      })
      .optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Aucune modification fournie pour la tâche.",
  });

export const createResourceSchema = z.object({
  titre: z
    .string({ message: "Veuillez saisir le titre de la ressource." })
    .trim()
    .min(2, "Le titre de la ressource doit contenir au moins 2 caractères.")
    .max(250, "Le titre ne doit pas dépasser 250 caractères."),
  type: z
    .enum(["DOCUMENT", "LINK", "VIDEO"], {
      message: "Type de ressource invalide.",
    })
    .optional(),
  url: safeHttpUrlField("Le lien de la ressource"),
});

export const createProgramCommentSchema = z.object({
  content: z
    .string({ message: "Veuillez saisir votre commentaire." })
    .trim()
    .min(1, "Le commentaire ne peut pas être vide.")
    .max(2000, "Le commentaire ne doit pas dépasser 2000 caractères."),
  goalId: z
    .string()
    .trim()
    .max(64)
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  taskId: z
    .string()
    .trim()
    .max(64)
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
});

export const mentorSearchFilterSchema = z.object({
  search: z.string().trim().max(150, "Recherche trop longue.").optional(),
  expertise: z.string().trim().max(100, "Expertise trop longue.").optional(),
  secteur: z.string().trim().max(100, "Secteur trop long.").optional(),
  pays: z.string().trim().max(100, "Pays trop long.").optional(),
  ville: z.string().trim().max(100, "Ville trop longue.").optional(),
  langue: z.string().trim().max(50, "Langue trop longue.").optional(),
  typesMentoring: z
    .enum(["INDIVIDUEL", "COLLECTIF", "LES_DEUX", ""])
    .optional(),
  minExperience: z
    .number()
    .int("L'expérience minimale doit être un nombre entier.")
    .min(0, "L'expérience minimale ne peut pas être négative.")
    .max(60, "L'expérience minimale ne peut pas dépasser 60 ans.")
    .optional(),
  disponibilite: z
    .string()
    .trim()
    .max(150, "Disponibilité trop longue.")
    .optional(),
  page: z.number().int().min(1).max(500).optional(),
  limit: z.number().int().min(1).max(50).optional(),
});

export const matchingFilterSchema = z.object({
  minScore: z
    .number()
    .min(0, "Le score minimal doit être compris entre 0 et 100.")
    .max(100, "Le score minimal doit être compris entre 0 et 100.")
    .optional(),
  secteur: z.string().trim().max(100, "Secteur trop long.").optional(),
  langue: z.string().trim().max(50, "Langue trop longue.").optional(),
  typesMentoring: z
    .enum(["INDIVIDUEL", "COLLECTIF", "LES_DEUX", ""])
    .optional(),
});
