import { z } from "zod";
import { entityIdField, safeHttpUrlField } from "./common";

export const startConversationSchema = z.object({
  recipientId: entityIdField("Le destinataire"),
});

export const messageAttachmentSchema = z.object({
  fileName: z
    .string({ message: "Nom de fichier manquant." })
    .trim()
    .min(1, "Nom de fichier manquant.")
    .max(255, "Le nom du fichier est trop long."),
  fileUrl: safeHttpUrlField("Le lien de la pièce jointe"),
  fileSize: z
    .number({ message: "Taille de fichier invalide." })
    .int()
    .min(1, "Le fichier est vide.")
    .max(10_485_760, "La pièce jointe dépasse la taille maximale autorisée."),
  mimeType: z
    .string()
    .trim()
    .min(1, "Type de fichier manquant.")
    .max(150, "Type de fichier invalide."),
});

export const sendMessageSchema = z.object({
  conversationId: entityIdField("La conversation"),
  content: z
    .string({ message: "Veuillez écrire un message." })
    .trim()
    .min(1, "Votre message ne peut pas être vide.")
    .max(5000, "Votre message ne doit pas dépasser 5000 caractères."),
  attachments: z
    .array(messageAttachmentSchema)
    .max(5, "Vous pouvez joindre au maximum 5 fichiers par message.")
    .optional(),
});
