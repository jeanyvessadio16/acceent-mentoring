import { z } from "zod";
import { entityIdField } from "./common";

export const ADMIN_USER_STATUS_ACTION_VALUES = [
  "approved",
  "rejected",
  "suspended",
  "active",
] as const;

export const ADMIN_ASSIGNABLE_ROLE_VALUES = [
  "BENEFICIAIRE",
  "MENTOR",
  "EXPERT",
  "PARTENAIRE",
  "ADMIN",
] as const;

export const adminUpdateUserStatusSchema = z.object({
  userId: entityIdField("Le compte utilisateur"),
  newStatus: z.enum(ADMIN_USER_STATUS_ACTION_VALUES, {
    message: "Statut de compte invalide.",
  }),
});

export const adminUpdateUserRoleSchema = z.object({
  userId: entityIdField("Le compte utilisateur"),
  role: z.enum(ADMIN_ASSIGNABLE_ROLE_VALUES, {
    message: "Rôle utilisateur invalide.",
  }),
});
