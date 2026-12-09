"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { deleteMyAccountAction } from "@/lib/actions/profile";
import { getFirstZodError } from "@/lib/schemas/common";
import { deleteAccountConfirmSchema } from "@/lib/schemas/profile";
import { Button } from "@/components/ui/button";

export interface DeleteAccountConfirmFormProps {
  onError?: (message: string | null) => void;
}

export function DeleteAccountConfirmForm({
  onError,
}: DeleteAccountConfirmFormProps) {
  const router = useRouter();
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  function reportError(message: string | null) {
    setLocalError(message);
    onError?.(message);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    reportError(null);

    const parsed = deleteAccountConfirmSchema.safeParse({
      confirmation: deleteConfirmText,
    });
    if (!parsed.success) {
      reportError(
        getFirstZodError(
          parsed.error,
          "Veuillez saisir SUPPRIMER pour confirmer la suppression."
        )
      );
      return;
    }

    setIsDeletingAccount(true);
    try {
      const res = await deleteMyAccountAction();
      if (res.success) {
        router.push("/");
        router.refresh();
      } else {
        reportError(res.message);
      }
    } catch {
      reportError("Une erreur est survenue lors de la suppression du compte.");
    } finally {
      setIsDeletingAccount(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="p-4 rounded-xl border border-destructive/30 bg-destructive/5 space-y-3"
    >
      <p className="text-xs font-semibold text-destructive">
        Action irréversible : toutes vos données personnelles, demandes,
        parcours, messages ainsi que vos fichiers stockés (photo de profil, CV,
        pièces jointes et ressources) seront définitivement supprimés.
      </p>

      {localError && !onError && (
        <p className="text-xs font-medium text-red-700">{localError}</p>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={deleteConfirmText}
          onChange={(e) => setDeleteConfirmText(e.target.value)}
          placeholder="Saisissez SUPPRIMER pour confirmer"
          aria-label="Confirmation de suppression du compte"
          className="flex-1 px-3 py-2 rounded-xl border border-destructive/30 bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-destructive/20"
        />
        <Button
          type="submit"
          disabled={
            isDeletingAccount ||
            deleteConfirmText.trim().toUpperCase() !== "SUPPRIMER"
          }
          className="bg-destructive hover:bg-destructive/90 text-white text-xs font-semibold rounded-xl h-9 px-4"
        >
          {isDeletingAccount ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
          ) : null}
          Confirmer la suppression
        </Button>
      </div>
    </form>
  );
}
