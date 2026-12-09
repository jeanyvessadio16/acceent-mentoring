"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";

import { createReportAction } from "@/lib/actions/catalogs";
import { createReportSchema } from "@/lib/schemas/catalogs";
import { getFirstZodError } from "@/lib/schemas/common";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export interface ReportFormProps {
  reportedUserId?: string;
  targetType: string;
  targetId: string;
  onCancel: () => void;
  onSubmitted?: () => void;
}

export function ReportForm({
  reportedUserId,
  targetType,
  targetId,
  onCancel,
  onSubmitted,
}: ReportFormProps) {
  const [motif, setMotif] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = createReportSchema.safeParse({
      reportedUserId,
      targetType,
      targetId,
      motif,
    });
    if (!parsed.success) {
      setErrorMessage(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await createReportAction(parsed.data);

      if (!res.ok) {
        setErrorMessage(res.error ?? "Impossible d'envoyer ce signalement.");
        return;
      }

      setSuccessMessage(
        "Signalement transmis à l'équipe de modération ACCEENT."
      );
      setMotif("");
      onSubmitted?.();
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="report-motif">
          Motif du signalement{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <textarea
          id="report-motif"
          value={motif}
          onChange={(e) => setMotif(e.target.value)}
          rows={4}
          required
          placeholder="Décrivez précisément la situation observée..."
          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
        />
      </div>

      {errorMessage && (
        <p className="text-xs font-medium text-red-600">{errorMessage}</p>
      )}

      {successMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="rounded-full"
        >
          Fermer
        </Button>
        <Button
          type="submit"
          variant="destructive"
          disabled={isPending}
          className="rounded-full"
        >
          {isPending && <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />}
          Envoyer le signalement
        </Button>
      </div>
    </form>
  );
}
