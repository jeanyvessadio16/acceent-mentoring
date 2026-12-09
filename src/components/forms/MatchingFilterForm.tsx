"use client";

import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";

import { getFirstZodError } from "@/lib/schemas/common";
import { matchingFilterSchema } from "@/lib/schemas/mentoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface MatchingFilterValues {
  minScore?: number;
  secteur?: string;
  langue?: string;
  typesMentoring?: "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | "";
}

export interface MatchingFilterFormProps {
  hasFiltered: boolean;
  isPending: boolean;
  onApply: (filter: MatchingFilterValues) => void;
  onReset: () => void;
  onError?: (message: string | null) => void;
}

export function MatchingFilterForm({
  hasFiltered,
  isPending,
  onApply,
  onReset,
  onError,
}: MatchingFilterFormProps) {
  const [minScore, setMinScore] = useState("");
  const [secteur, setSecteur] = useState("");
  const [langue, setLangue] = useState("");
  const [typesMentoring, setTypesMentoring] = useState<
    "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | ""
  >("");
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);
    onError?.(null);

    const parsedScore = minScore ? Number(minScore) : undefined;
    const parsed = matchingFilterSchema.safeParse({
      minScore: parsedScore,
      secteur,
      langue,
      typesMentoring,
    });
    if (!parsed.success) {
      const msg = getFirstZodError(parsed.error);
      setLocalError(msg);
      onError?.(msg);
      return;
    }

    onApply(parsed.data);
  }

  function handleReset() {
    setMinScore("");
    setSecteur("");
    setLangue("");
    setTypesMentoring("");
    setLocalError(null);
    onError?.(null);
    onReset();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2">
      <div className="p-3.5 rounded-2xl bg-muted/50 border border-border/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-center">
        <select
          value={minScore}
          onChange={(e) => setMinScore(e.target.value)}
          aria-label="Compatibilité minimale"
          className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
        >
          <option value="">Compatibilité : Toutes</option>
          <option value="50">50% et plus</option>
          <option value="70">70% et plus</option>
          <option value="85">85% et plus</option>
        </select>

        <Input
          value={secteur}
          onChange={(e) => setSecteur(e.target.value)}
          placeholder="Secteur..."
          aria-label="Filtrer par secteur"
          className="h-9 rounded-xl text-xs bg-background"
        />

        <Input
          value={langue}
          onChange={(e) => setLangue(e.target.value)}
          placeholder="Langue..."
          aria-label="Filtrer par langue"
          className="h-9 rounded-xl text-xs bg-background"
        />

        <select
          value={typesMentoring}
          onChange={(e) =>
            setTypesMentoring(
              e.target.value as "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | ""
            )
          }
          aria-label="Format d'accompagnement"
          className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs"
        >
          <option value="">Tous les formats</option>
          <option value="INDIVIDUEL">Individuel</option>
          <option value="COLLECTIF">En groupe</option>
          <option value="LES_DEUX">Individuel ou groupe</option>
        </select>

        <div className="flex items-center gap-1.5 justify-end">
          {hasFiltered && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={isPending}
              onClick={handleReset}
              title="Effacer les filtres"
              className="rounded-full h-9 px-2.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            type="submit"
            size="xs"
            disabled={isPending}
            className="rounded-full h-9 px-4 text-xs flex-1 sm:flex-initial"
          >
            {isPending && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />}
            Appliquer
          </Button>
        </div>
      </div>

      {localError && !onError && (
        <p className="text-xs font-medium text-red-600">{localError}</p>
      )}
    </form>
  );
}
