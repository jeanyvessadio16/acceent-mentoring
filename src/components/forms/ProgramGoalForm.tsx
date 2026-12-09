"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";

import { createProgramGoalAction } from "@/lib/actions/mentoring";
import { getFirstZodError } from "@/lib/schemas/common";
import { createGoalSchema } from "@/lib/schemas/mentoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface ProgramGoalFormProps {
  programId: string;
  onSuccess: () => void;
  onError?: (message: string) => void;
}

export function ProgramGoalForm({
  programId,
  onSuccess,
  onError,
}: ProgramGoalFormProps) {
  const [goalTitle, setGoalTitle] = useState("");
  const [goalIndicators, setGoalIndicators] = useState("");
  const [goalDue, setGoalDue] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function reportError(message: string) {
    setLocalError(message);
    onError?.(message);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);

    const parsed = createGoalSchema.safeParse({
      titre: goalTitle,
      indicateurs: goalIndicators || undefined,
      echeance: goalDue
        ? new Date(`${goalDue}T12:00:00.000Z`).toISOString()
        : undefined,
    });
    if (!parsed.success) {
      reportError(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await createProgramGoalAction(programId, parsed.data);
      if (!res.ok) {
        reportError(res.error ?? "Erreur lors de l'ajout de l'objectif.");
        return;
      }
      setGoalTitle("");
      setGoalIndicators("");
      setGoalDue("");
      onSuccess();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="pt-3 border-t border-border/70 space-y-2"
    >
      {localError && !onError && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <Input
          value={goalTitle}
          onChange={(e) => setGoalTitle(e.target.value)}
          placeholder="Nouvel objectif SMART..."
          className="sm:col-span-4 h-9 rounded-xl text-xs"
          required
        />
        <Input
          value={goalIndicators}
          onChange={(e) => setGoalIndicators(e.target.value)}
          placeholder="Indicateur de succès"
          className="sm:col-span-3 h-9 rounded-xl text-xs"
        />
        <Input
          type="date"
          value={goalDue}
          onChange={(e) => setGoalDue(e.target.value)}
          aria-label="Échéance de l'objectif"
          className="sm:col-span-3 h-9 rounded-xl text-xs"
        />
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="sm:col-span-2 rounded-xl h-9 text-xs"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5 mr-1" />
          )}
          Ajouter
        </Button>
      </div>
    </form>
  );
}
