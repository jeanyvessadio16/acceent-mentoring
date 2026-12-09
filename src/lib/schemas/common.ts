import { z } from "zod";
import { isSafeHttpUrl } from "@/lib/utils/url-safety";

/**
 * Retourne le premier message d'erreur lisible d'un ZodError
 */
export function getFirstZodError(
  error: z.ZodError,
  fallback = "Veuillez vérifier les informations saisies."
): string {
  return error.issues[0]?.message || fallback;
}

/**
 * Extrait les premiers messages d'erreur par nom de champ racine
 */
export function getZodFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

/**
 * Champ URL obligatoire sécurisé (http:// ou https:// uniquement)
 */
export function safeHttpUrlField(label = "Le lien") {
  return z
    .string({ message: `${label} est obligatoire.` })
    .trim()
    .min(1, `${label} est obligatoire.`)
    .max(2048, `${label} est trop long.`)
    .refine(
      (val) => isSafeHttpUrl(val),
      `${label} doit commencer par https:// ou http://.`
    );
}

/**
 * Champ URL optionnel sécurisé (chaîne vide transformée en undefined)
 */
export function optionalSafeHttpUrlField(label = "Le lien") {
  return z
    .string()
    .trim()
    .max(2048, `${label} est trop long.`)
    .refine(
      (val) => val === "" || isSafeHttpUrl(val),
      `${label} doit commencer par https:// ou http://.`
    )
    .transform((val) => (val === "" ? undefined : val))
    .optional();
}

/**
 * Champ URL optionnel et nullable (permet null ou "" pour effacer un visuel)
 */
export function nullableSafeHttpUrlField(label = "Le lien") {
  return z
    .string()
    .trim()
    .max(2048, `${label} est trop long.`)
    .refine(
      (val) => val === "" || isSafeHttpUrl(val),
      `${label} doit commencer par https:// ou http://.`
    )
    .nullable()
    .optional();
}

/**
 * Chaîne de date/heure ISO valide
 */
export function isoDateStringField(
  message = "Veuillez fournir une date valide."
) {
  return z
    .string({ message })
    .trim()
    .min(1, message)
    .refine((val) => !Number.isNaN(Date.parse(val)), message);
}

/**
 * Identifiant non vide (UUID ou identifiant interne)
 */
export function entityIdField(label = "L'identifiant") {
  return z
    .string({ message: `${label} est requis.` })
    .trim()
    .min(1, `${label} est requis.`)
    .max(150, `${label} est invalide.`);
}
