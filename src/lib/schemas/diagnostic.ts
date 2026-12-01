import { z } from "zod";

export const DIAGNOSTIC_ACCOMPAGNEMENT_VALUES = [
  "INDIVIDUEL",
  "COLLECTIF",
  "LES_DEUX",
] as const;

export const diagnosticStep1Schema = z.object({
  situation: z
    .string({ message: "Veuillez sélectionner votre situation actuelle." })
    .trim()
    .min(2, "Veuillez sélectionner votre situation actuelle.")
    .max(80, "Situation invalide."),
  niveau: z
    .string({ message: "Veuillez indiquer votre niveau d'expérience." })
    .trim()
    .min(2, "Veuillez indiquer votre niveau d'expérience.")
    .max(80, "Niveau d'expérience invalide."),
});

export const diagnosticStep2Schema = z.object({
  domaine: z
    .string({ message: "Veuillez sélectionner un grand domaine." })
    .trim()
    .min(2, "Veuillez sélectionner un grand domaine.")
    .max(100, "Domaine invalide."),
  secteur: z
    .string({ message: "Veuillez préciser votre secteur ou métier." })
    .trim()
    .min(2, "Veuillez préciser votre secteur ou métier (au moins 2 caractères).")
    .max(150, "Le secteur ne doit pas dépasser 150 caractères."),
});

export const diagnosticStep3Schema = z
  .object({
    objectifPrincipal: z
      .string({ message: "Veuillez préciser votre objectif prioritaire." })
      .trim()
      .min(5, "Veuillez décrire votre objectif principal (au moins 5 caractères).")
      .max(1000, "L'objectif ne doit pas dépasser 1000 caractères."),
    competences: z
      .array(z.string().trim().min(1).max(100))
      .max(30, "Vous pouvez sélectionner au maximum 30 compétences."),
    besoins: z
      .array(z.string().trim().min(1).max(100))
      .max(30, "Vous pouvez sélectionner au maximum 30 besoins."),
  })
  .refine(
    (data) => data.competences.length > 0 || data.besoins.length > 0,
    {
      message:
        "Veuillez sélectionner au moins une compétence cible ou un besoin prioritaire.",
      path: ["competences"],
    }
  );

export const diagnosticStep4Schema = z.object({
  typeAccompagnement: z.enum(DIAGNOSTIC_ACCOMPAGNEMENT_VALUES, {
    message: "Veuillez choisir votre format d'accompagnement.",
  }),
  disponibilite: z
    .string({ message: "Veuillez indiquer votre disponibilité." })
    .trim()
    .min(2, "Veuillez indiquer votre disponibilité.")
    .max(150, "Disponibilité trop longue."),
  preferenceMentoring: z
    .string({ message: "Veuillez choisir votre canal préféré." })
    .trim()
    .min(2, "Veuillez choisir votre canal préféré.")
    .max(100, "Préférence invalide."),
});

export const diagnosticSchema = z
  .object({
    ...diagnosticStep1Schema.shape,
    ...diagnosticStep2Schema.shape,
    objectifPrincipal: z
      .string({ message: "Veuillez préciser votre objectif prioritaire." })
      .trim()
      .min(5, "Veuillez décrire votre objectif principal (au moins 5 caractères).")
      .max(1000, "L'objectif ne doit pas dépasser 1000 caractères."),
    competences: z
      .array(z.string().trim().min(1).max(100))
      .max(30, "Vous pouvez sélectionner au maximum 30 compétences."),
    besoins: z
      .array(z.string().trim().min(1).max(100))
      .max(30, "Vous pouvez sélectionner au maximum 30 besoins."),
    contraintes: z
      .array(z.string().trim().min(1).max(200))
      .max(20)
      .optional(),
    ...diagnosticStep4Schema.shape,
  })
  .refine(
    (data) => data.competences.length > 0 || data.besoins.length > 0,
    {
      message:
        "Veuillez sélectionner au moins une compétence cible ou un besoin prioritaire.",
      path: ["competences"],
    }
  );

export type DiagnosticValidatedData = z.infer<typeof diagnosticSchema>;
