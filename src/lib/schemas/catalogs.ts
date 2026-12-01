import { z } from "zod";
import {
  entityIdField,
  isoDateStringField,
  nullableSafeHttpUrlField,
  optionalSafeHttpUrlField,
  safeHttpUrlField,
} from "./common";

export const MASTERCLASS_STATUS_VALUES = [
  "UPCOMING",
  "LIVE",
  "COMPLETED",
  "CANCELLED",
] as const;

export const OPPORTUNITY_CATEGORY_VALUES = [
  "EMPLOI",
  "STAGE",
  "FORMATION",
  "CONCOURS",
  "BOURSE",
  "FINANCEMENT",
  "APPEL_PROJETS",
  "EVENEMENT",
] as const;

export const OPPORTUNITY_STATUS_VALUES = [
  "ACTIVE",
  "EXPIRED",
  "ARCHIVED",
] as const;

export const REPORT_STATUS_VALUES = [
  "PENDING",
  "REVIEWED",
  "RESOLVED",
  "DISMISSED",
] as const;

export const createMasterclassSchema = z.object({
  titre: z
    .string({ message: "Veuillez indiquer le titre de la session." })
    .trim()
    .min(3, "Le titre doit contenir au moins 3 caractères.")
    .max(200, "Le titre ne doit pas dépasser 200 caractères."),
  intervenant: z
    .string({ message: "Veuillez indiquer le nom de l'intervenant." })
    .trim()
    .min(2, "Le nom de l'intervenant doit contenir au moins 2 caractères.")
    .max(150, "Le nom de l'intervenant ne doit pas dépasser 150 caractères."),
  description: z
    .string({ message: "Veuillez rédiger une description." })
    .trim()
    .min(10, "La description doit contenir au moins 10 caractères.")
    .max(3000, "La description ne doit pas dépasser 3000 caractères."),
  categorie: z
    .string({ message: "Veuillez indiquer une thématique." })
    .trim()
    .min(2, "La thématique doit contenir au moins 2 caractères.")
    .max(100, "La thématique ne doit pas dépasser 100 caractères."),
  dateSession: isoDateStringField("Veuillez choisir une date et une heure valides."),
  duree: z
    .number({ message: "Veuillez indiquer une durée valide en minutes." })
    .int("La durée doit être un nombre entier.")
    .min(1, "La durée minimale est de 1 minute.")
    .max(720, "La durée maximale est de 720 minutes (12 heures)."),
  imageUrl: optionalSafeHttpUrlField("Le lien de l'affiche"),
  imageBase64: z
    .string()
    .max(8_000_000, "L'affiche dépasse la taille maximale autorisée (5 Mo).")
    .optional(),
  lienLive: optionalSafeHttpUrlField("Le lien de diffusion en direct"),
  lienReplay: optionalSafeHttpUrlField("Le lien de rediffusion"),
  statut: z.enum(MASTERCLASS_STATUS_VALUES).optional(),
  maxParticipants: z
    .number()
    .int("Le nombre de places doit être un entier.")
    .min(1, "Le nombre minimal de places est de 1.")
    .max(10000, "Nombre maximal de places dépassé.")
    .optional(),
});

export const updateMasterclassSchema = z
  .object({
    titre: z.string().trim().min(3).max(200).optional(),
    intervenant: z.string().trim().min(2).max(150).optional(),
    description: z.string().trim().min(10).max(3000).optional(),
    categorie: z.string().trim().min(2).max(100).optional(),
    dateSession: isoDateStringField("Date de session invalide.").optional(),
    duree: z.number().int().min(1).max(720).optional(),
    imageUrl: nullableSafeHttpUrlField("Le lien de l'affiche"),
    imageBase64: z
      .string()
      .max(8_000_000, "L'affiche dépasse la taille maximale autorisée (5 Mo).")
      .optional(),
    lienLive: optionalSafeHttpUrlField("Le lien de diffusion en direct"),
    lienReplay: optionalSafeHttpUrlField("Le lien de rediffusion"),
    statut: z.enum(MASTERCLASS_STATUS_VALUES).optional(),
    maxParticipants: z.number().int().min(1).max(10000).optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Aucune modification fournie pour la masterclass.",
  });

export const createMasterclassResourceSchema = z.object({
  titre: z
    .string({ message: "Veuillez indiquer le titre du support." })
    .trim()
    .min(2, "Le titre du support doit contenir au moins 2 caractères.")
    .max(250, "Le titre ne doit pas dépasser 250 caractères."),
  type: z.enum(["DOCUMENT", "LINK", "VIDEO"]).optional(),
  url: safeHttpUrlField("Le lien du support pédagogique"),
});

export const createOpportunitySchema = z.object({
  titre: z
    .string({ message: "Veuillez saisir le titre de l'opportunité." })
    .trim()
    .min(3, "Le titre doit contenir au moins 3 caractères.")
    .max(200, "Le titre ne doit pas dépasser 200 caractères."),
  organisation: z
    .string({ message: "Veuillez indiquer l'organisation." })
    .trim()
    .min(2, "Le nom de l'organisation doit contenir au moins 2 caractères.")
    .max(150, "Le nom de l'organisation ne doit pas dépasser 150 caractères."),
  categorie: z.enum(OPPORTUNITY_CATEGORY_VALUES, {
    message: "Veuillez choisir une catégorie valide.",
  }),
  description: z
    .string({ message: "Veuillez décrire l'opportunité." })
    .trim()
    .min(10, "La description doit contenir au moins 10 caractères.")
    .max(4000, "La description ne doit pas dépasser 4000 caractères."),
  localisation: z
    .string()
    .trim()
    .max(150, "La localisation ne doit pas dépasser 150 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  typeContrat: z
    .string()
    .trim()
    .max(100, "Le type de contrat ne doit pas dépasser 100 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  lienCandidature: safeHttpUrlField("Le lien de candidature"),
  dateExpiration: isoDateStringField("Veuillez indiquer une date limite valide."),
});

export const updateOpportunitySchema = z
  .object({
    titre: z.string().trim().min(3).max(200).optional(),
    organisation: z.string().trim().min(2).max(150).optional(),
    categorie: z.enum(OPPORTUNITY_CATEGORY_VALUES).optional(),
    description: z.string().trim().min(10).max(4000).optional(),
    localisation: z.string().trim().max(150).optional(),
    typeContrat: z.string().trim().max(100).optional(),
    lienCandidature: optionalSafeHttpUrlField("Le lien de candidature"),
    dateExpiration: isoDateStringField("Date limite invalide.").optional(),
    status: z.enum(OPPORTUNITY_STATUS_VALUES).optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Aucune modification fournie pour l'opportunité.",
  });

export const createReportSchema = z.object({
  reportedUserId: z
    .string()
    .trim()
    .max(100)
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  targetType: z
    .string({ message: "Type d'élément manquant." })
    .trim()
    .min(1, "Type d'élément manquant.")
    .max(80, "Type d'élément invalide."),
  targetId: entityIdField("L'élément signalé"),
  motif: z
    .string({ message: "Merci de préciser le motif du signalement." })
    .trim()
    .min(5, "Merci de détailler le motif de votre signalement (au moins 5 caractères).")
    .max(2000, "Le motif ne doit pas dépasser 2000 caractères."),
});

export const updateAdminReportSchema = z.object({
  status: z.enum(REPORT_STATUS_VALUES, {
    message: "Statut de traitement invalide.",
  }),
  adminNotes: z
    .string()
    .trim()
    .max(2000, "La note de suivi ne doit pas dépasser 2000 caractères.")
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
});

const weightValueSchema = z
  .number({ message: "Chaque coefficient doit être un nombre valide entre 0 et 1." })
  .min(0, "Un coefficient ne peut pas être négatif.")
  .max(1, "Un coefficient ne peut pas dépasser 1.");

export const matchingWeightsSchema = z
  .object({
    expertiseWeight: weightValueSchema,
    objectiveWeight: weightValueSchema,
    sectorWeight: weightValueSchema,
    availabilityWeight: weightValueSchema,
    languageWeight: weightValueSchema,
    formatWeight: weightValueSchema,
  })
  .refine(
    (w) => {
      const sum =
        w.expertiseWeight +
        w.objectiveWeight +
        w.sectorWeight +
        w.availabilityWeight +
        w.languageWeight +
        w.formatWeight;
      return sum >= 0.99 && sum <= 1.01;
    },
    {
      message: "La somme des 6 pondérations doit être égale à 1.00.",
    }
  );
