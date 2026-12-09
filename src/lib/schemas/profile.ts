import { z } from "zod";
import { REGEX_PATTERNS } from "./auth";
import { isSafeHttpUrl } from "@/lib/utils/url-safety";

export const PUBLIC_PROFILE_FIELD_VALUES = [
  "NOM_COMPLET",
  "PHOTO",
  "PAYS",
  "VILLE",
  "LOCALISATION",
  "NIVEAU_ETUDE",
  "SECTEUR_ACTIVITE",
  "ANNEES_EXPERIENCE",
  "COMPETENCES",
  "CENTRES_INTERET",
  "OBJECTIFS",
  "LANGUES",
  "DISPONIBILITE",
] as const;

export type PublicProfileField = (typeof PUBLIC_PROFILE_FIELD_VALUES)[number];

export const DEFAULT_PUBLIC_PROFILE_FIELDS: readonly PublicProfileField[] = [
  "PHOTO",
  "PAYS",
  "VILLE",
  "NIVEAU_ETUDE",
  "SECTEUR_ACTIVITE",
  "ANNEES_EXPERIENCE",
  "COMPETENCES",
  "CENTRES_INTERET",
  "OBJECTIFS",
  "LANGUES",
  "DISPONIBILITE",
];

export interface PublicProfileFieldCatalogItem {
  field: PublicProfileField;
  label: string;
  description: string;
  defaultPublic: boolean;
}

export const PUBLIC_PROFILE_FIELDS_CATALOG: readonly PublicProfileFieldCatalogItem[] =
  [
    {
      field: "NOM_COMPLET",
      label: "Nom de famille complet",
      description: "Afficher votre nom complet au lieu de son initiale.",
      defaultPublic: false,
    },
    {
      field: "PHOTO",
      label: "Photo de profil",
      description: "Afficher votre photo sur votre fiche publique.",
      defaultPublic: true,
    },
    {
      field: "PAYS",
      label: "Pays",
      description: "Afficher votre pays de résidence.",
      defaultPublic: true,
    },
    {
      field: "VILLE",
      label: "Ville",
      description: "Afficher votre ville.",
      defaultPublic: true,
    },
    {
      field: "LOCALISATION",
      label: "Quartier / localisation précise",
      description: "Afficher votre quartier ou précision géographique.",
      defaultPublic: false,
    },
    {
      field: "NIVEAU_ETUDE",
      label: "Formation",
      description: "Afficher votre diplôme ou niveau d'études.",
      defaultPublic: true,
    },
    {
      field: "SECTEUR_ACTIVITE",
      label: "Secteur d'activité",
      description: "Afficher votre domaine professionnel.",
      defaultPublic: true,
    },
    {
      field: "ANNEES_EXPERIENCE",
      label: "Années d'expérience",
      description: "Afficher votre expérience professionnelle.",
      defaultPublic: true,
    },
    {
      field: "COMPETENCES",
      label: "Compétences",
      description: "Afficher vos compétences clés.",
      defaultPublic: true,
    },
    {
      field: "CENTRES_INTERET",
      label: "Centres d'intérêt",
      description: "Afficher vos centres d'intérêt.",
      defaultPublic: true,
    },
    {
      field: "OBJECTIFS",
      label: "Objectifs",
      description: "Afficher vos objectifs professionnels.",
      defaultPublic: true,
    },
    {
      field: "LANGUES",
      label: "Langues parlées",
      description: "Afficher les langues que vous parlez.",
      defaultPublic: true,
    },
    {
      field: "DISPONIBILITE",
      label: "Disponibilité",
      description: "Afficher vos créneaux ou rythme de disponibilité.",
      defaultPublic: true,
    },
  ];

export const profileUpdateSchema = z.object({
  // Identité & Coordonnées
  firstName: z
    .string()
    .min(2, "Le prénom doit comporter au moins 2 caractères")
    .max(60, "Le prénom ne doit pas dépasser 60 caractères")
    .regex(REGEX_PATTERNS.NAME, "Le prénom contient des caractères non autorisés"),
  lastName: z
    .string()
    .min(2, "Le nom doit comporter au moins 2 caractères")
    .max(60, "Le nom ne doit pas dépasser 60 caractères")
    .regex(REGEX_PATTERNS.NAME, "Le nom contient des caractères non autorisés"),
  phone: z
    .string()
    .regex(/^\+?[0-9\s\-().]{8,25}$/, "Format de numéro de téléphone invalide (ex: +221 77 123 45 67)")
    .or(z.literal("")),
  photoUrl: z
    .string()
    .url("Veuillez fournir une URL d'image valide")
    .refine((v) => isSafeHttpUrl(v), "L'URL doit commencer par https:// ou http://")
    .or(z.literal(""))
    .optional(),
  pays: z.string().min(2, "Le pays est requis"),
  ville: z.string().max(100).optional().default(""),
  localisation: z.string().max(150).optional().default(""),

  // Démographie & Inclusion (Données protégées)
  age: z
    .number()
    .int("L'âge doit être un nombre entier")
    .min(15, "L'âge minimum est de 15 ans")
    .max(100, "Veuillez indiquer un âge valide")
    .nullable()
    .optional(),
  sexe: z.enum(["HOMME", "FEMME", ""]).optional(),
  milieuResidence: z.enum(["RURAL", "URBAIN", ""]).optional(),
  situationHandicap: z.boolean().default(false),

  // Parcours, Formation & Métier
  niveauEtude: z.string().max(100).optional().default(""),
  secteurActivite: z.string().max(100).optional().default(""),
  anneesExperience: z
    .number()
    .int()
    .min(0, "Les années d'expérience ne peuvent être négatives")
    .max(60, "Valeur d'expérience invalide")
    .default(0),

  // Compétences, Centres d'intérêt & Objectifs
  competences: z.array(z.string().min(1).max(50)).default([]),
  centresInteret: z.array(z.string().min(1).max(50)).default([]),
  objectifs: z.array(z.string().min(1).max(100)).default([]),
  langues: z.array(z.string().min(1).max(50)).default([]),
  disponibilite: z.string().max(150).optional().default(""),
  isPublic: z.boolean().default(true),
  publicFields: z
    .array(z.enum(PUBLIC_PROFILE_FIELD_VALUES))
    .max(20)
    .optional(),

  // Champs spécifiques aux Mentors / Experts (optionnels)
  fonction: z.string().max(100).optional().default(""),
  organisation: z.string().max(100).optional().default(""),
  biographie: z.string().max(1000).optional().default(""),
  typesMentoring: z.enum(["INDIVIDUEL", "COLLECTIF", "LES_DEUX"]).optional().default("INDIVIDUEL"),
  linkedinUrl: z
    .string()
    .url("URL LinkedIn invalide")
    .refine((v) => isSafeHttpUrl(v), "L'URL doit commencer par https:// ou http://")
    .or(z.literal(""))
    .optional()
    .default(""),
  mentorExpertises: z.array(z.string().min(1).max(60)).optional(),
  mentorSecteurs: z.array(z.string().min(1).max(80)).optional(),
  mentorPublicsAccompagnes: z.array(z.string().min(1).max(80)).optional(),
  mentorDisponibilites: z.string().max(150).optional(),
  mentorReferences: z.string().max(300).optional(),
});

export type ProfileUpdateFormData = z.infer<typeof profileUpdateSchema>;

export const profilePrivacySchema = z
  .object({
    isPublic: z.boolean().optional(),
    publicFields: z
      .array(z.enum(PUBLIC_PROFILE_FIELD_VALUES))
      .max(20)
      .optional(),
  })
  .refine(
    (data) => data.isPublic !== undefined || data.publicFields !== undefined,
    {
      message: "Veuillez modifier au moins une option de confidentialité.",
    }
  );

export type ProfilePrivacyFormData = z.infer<typeof profilePrivacySchema>;

export const deleteAccountConfirmSchema = z.object({
  confirmation: z
    .string({
      message: "Veuillez saisir SUPPRIMER pour confirmer la suppression.",
    })
    .trim()
    .refine((val) => val.toUpperCase() === "SUPPRIMER", {
      message: "Veuillez saisir SUPPRIMER pour confirmer la suppression.",
    }),
});

export type DeleteAccountConfirmData = z.infer<
  typeof deleteAccountConfirmSchema
>;
