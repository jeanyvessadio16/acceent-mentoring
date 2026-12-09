"use client";

import { useState } from "react";
import { Loader2, RotateCcw, Search, SlidersHorizontal } from "lucide-react";

import type { MentorSearchFilter } from "@/lib/actions/mentoring";
import { getFirstZodError } from "@/lib/schemas/common";
import { mentorSearchFilterSchema } from "@/lib/schemas/mentoring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface MentorSearchFilterFormProps {
  totalDisplayed: number;
  hasFiltered: boolean;
  isPending: boolean;
  onSearch: (filter: MentorSearchFilter) => void;
  onReset: () => void;
}

export function MentorSearchFilterForm({
  totalDisplayed,
  hasFiltered,
  isPending,
  onSearch,
  onReset,
}: MentorSearchFilterFormProps) {
  const [search, setSearch] = useState("");
  const [expertise, setExpertise] = useState("");
  const [secteur, setSecteur] = useState("");
  const [pays, setPays] = useState("");
  const [ville, setVille] = useState("");
  const [langue, setLangue] = useState("");
  const [typesMentoring, setTypesMentoring] = useState<
    "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | ""
  >("");
  const [minExperience, setMinExperience] = useState("");
  const [disponibilite, setDisponibilite] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    const parsedExp =
      minExperience.trim() !== "" ? Number(minExperience) : undefined;
    const parsed = mentorSearchFilterSchema.safeParse({
      search,
      expertise,
      secteur,
      pays,
      ville,
      langue,
      typesMentoring,
      minExperience: parsedExp,
      disponibilite,
      limit: 30,
    });
    if (!parsed.success) {
      setErrorMessage(getFirstZodError(parsed.error));
      return;
    }

    onSearch(parsed.data);
  }

  function handleReset() {
    setSearch("");
    setExpertise("");
    setSecteur("");
    setPays("");
    setVille("");
    setLangue("");
    setTypesMentoring("");
    setMinExperience("");
    setDisponibilite("");
    setErrorMessage(null);
    onReset();
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-card rounded-3xl border border-border p-5 sm:p-6 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          <span>Filtrer les mentors</span>
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          {totalDisplayed} mentor{totalDisplayed > 1 ? "s" : ""} affiché
          {totalDisplayed > 1 ? "s" : ""}
          {hasFiltered ? " (résultats filtrés)" : ""}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nom, fonction, organisation, mot-clé..."
            aria-label="Rechercher un mentor"
            className="pl-9 rounded-xl h-9"
          />
        </div>
        <Input
          value={expertise}
          onChange={(e) => setExpertise(e.target.value)}
          placeholder="Expertise (ex: Finance)"
          aria-label="Filtrer par expertise"
          className="rounded-xl h-9"
        />
        <Input
          value={secteur}
          onChange={(e) => setSecteur(e.target.value)}
          placeholder="Secteur (ex: Tech, Agro)"
          aria-label="Filtrer par secteur"
          className="rounded-xl h-9"
        />
        <Input
          value={pays}
          onChange={(e) => setPays(e.target.value)}
          placeholder="Pays (ex: Sénégal)"
          aria-label="Filtrer par pays"
          className="rounded-xl h-9"
        />
        <Input
          value={ville}
          onChange={(e) => setVille(e.target.value)}
          placeholder="Ville (ex: Dakar)"
          aria-label="Filtrer par ville"
          className="rounded-xl h-9"
        />
        <Input
          value={langue}
          onChange={(e) => setLangue(e.target.value)}
          placeholder="Langue (ex: Français)"
          aria-label="Filtrer par langue"
          className="rounded-xl h-9"
        />
        <select
          value={typesMentoring}
          onChange={(e) =>
            setTypesMentoring(
              e.target.value as "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | ""
            )
          }
          aria-label="Format de mentoring"
          className="h-9 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">Tous les formats</option>
          <option value="INDIVIDUEL">Mentoring individuel</option>
          <option value="COLLECTIF">Mentoring collectif</option>
          <option value="LES_DEUX">Individuel &amp; Collectif</option>
        </select>
        <Input
          type="number"
          min={0}
          max={60}
          value={minExperience}
          onChange={(e) => setMinExperience(e.target.value)}
          placeholder="Expérience min (ans)"
          aria-label="Années d'expérience minimum"
          className="rounded-xl h-9"
        />
        <Input
          value={disponibilite}
          onChange={(e) => setDisponibilite(e.target.value)}
          placeholder="Disponibilité (ex: soir, weekend)"
          aria-label="Filtrer par disponibilité"
          className="rounded-xl h-9"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleReset}
          disabled={isPending}
          className="rounded-full"
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
          Réinitialiser
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="rounded-full"
        >
          {isPending ? (
            <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5 mr-1.5" />
          )}
          Rechercher
        </Button>
      </div>

      {errorMessage && (
        <p className="text-xs font-medium text-red-600">{errorMessage}</p>
      )}
    </form>
  );
}
