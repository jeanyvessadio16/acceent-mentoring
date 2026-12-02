"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Users,
  ArrowRight,
  SlidersHorizontal,
  RefreshCw,
  RotateCcw,
  Loader2,
  Sparkles,
} from "lucide-react";
import {
  getMatchingRecommendationsAction,
  recalculateMatchingAction,
  type MatchingRecommendationApiItem,
} from "@/lib/actions/mentoring";
import { getFirstZodError } from "@/lib/schemas/common";
import { matchingFilterSchema } from "@/lib/schemas/mentoring";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { ROUTES } from "@/lib/constants";
import type { BeneficiaryDashboardData } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface BeneficiaryRecommendedMentorsCardProps {
  mentors: BeneficiaryDashboardData["recommendedMentors"];
  maxVisible?: number;
  showCatalogLink?: boolean;
}

export function mapRecommendationsToDashboardItems(
  items: MatchingRecommendationApiItem[]
): BeneficiaryDashboardData["recommendedMentors"] {
  return items.map((m) => ({
    id: m.mentorProfileId,
    mentorId: m.mentorId,
    nom: m.nom,
    prenom: m.prenom,
    photoUrl: m.photoUrl,
    fonction: m.fonction,
    organisation: m.organisation,
    expertises: m.expertises ?? [],
    anneesExperience: m.anneesExperience ?? 0,
    isAvailable: true,
    scoreTotal: m.scoreTotal,
    detailsScores: m.detailsScores,
    justification: m.justification,
  }));
}

export function BeneficiaryRecommendedMentorsCard({
  mentors: initialMentors,
  maxVisible = 4,
  showCatalogLink = true,
}: BeneficiaryRecommendedMentorsCardProps) {
  const [mentors, setMentors] =
    useState<BeneficiaryDashboardData["recommendedMentors"]>(initialMentors);
  const [showFilters, setShowFilters] = useState(false);
  const [minScore, setMinScore] = useState("");
  const [secteur, setSecteur] = useState("");
  const [langue, setLangue] = useState("");
  const [typesMentoring, setTypesMentoring] = useState<
    "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | ""
  >("");
  const [hasFiltered, setHasFiltered] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleFilter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    const parsedScore = minScore ? Number(minScore) : undefined;
    const parsed = matchingFilterSchema.safeParse({
      minScore: parsedScore,
      secteur,
      langue,
      typesMentoring,
    });
    if (!parsed.success) {
      setErrorMessage(getFirstZodError(parsed.error));
      return;
    }

    startTransition(async () => {
      const res = await getMatchingRecommendationsAction(parsed.data);
      if (!res.ok) {
        setErrorMessage(
          res.error ?? "Impossible de filtrer les recommandations."
        );
        return;
      }
      setMentors(
        mapRecommendationsToDashboardItems(res.data).slice(0, maxVisible)
      );
      setHasFiltered(true);
    });
  }

  function handleReset() {
    setMinScore("");
    setSecteur("");
    setLangue("");
    setTypesMentoring("");
    setHasFiltered(false);
    setErrorMessage(null);
    setMentors(initialMentors);
  }

  function handleRecalculate() {
    setErrorMessage(null);
    startTransition(async () => {
      const res = await recalculateMatchingAction();
      if (!res.ok) {
        setErrorMessage(res.error ?? "Impossible d'actualiser la sélection.");
        return;
      }
      setMentors(
        mapRecommendationsToDashboardItems(res.data).slice(0, maxVisible)
      );
      setHasFiltered(false);
    });
  }

  return (
    <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-secondary" />
          <h3 className="text-base font-bold text-foreground">
            Mentors recommandés pour vous
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              showFilters || hasFiltered
                ? "border-secondary/40 bg-secondary/10 text-secondary"
                : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filtrer</span>
          </button>

          <button
            type="button"
            disabled={isPending}
            onClick={handleRecalculate}
            title="Actualiser les suggestions"
            className="p-1.5 rounded-full text-muted-foreground hover:text-primary hover:bg-muted transition-colors disabled:opacity-60"
            aria-label="Actualiser les mentors conseillés"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`}
            />
          </button>

          {showCatalogLink && (
            <Link
              href={ROUTES.BENEFICIARY.MENTORS}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Tous les mentors</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {showFilters && (
        <form
          onSubmit={handleFilter}
          className="p-3.5 rounded-2xl bg-muted/50 border border-border/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-center"
        >
          <select
            value={minScore}
            onChange={(e) => setMinScore(e.target.value)}
            aria-label="Compatibilité minimale"
            className="h-9 rounded-xl border border-input bg-white px-2.5 text-xs"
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
            className="h-9 rounded-xl text-xs bg-white"
          />

          <Input
            value={langue}
            onChange={(e) => setLangue(e.target.value)}
            placeholder="Langue..."
            aria-label="Filtrer par langue"
            className="h-9 rounded-xl text-xs bg-white"
          />

          <select
            value={typesMentoring}
            onChange={(e) =>
              setTypesMentoring(
                e.target.value as "INDIVIDUEL" | "COLLECTIF" | "LES_DEUX" | ""
              )
            }
            aria-label="Format d'accompagnement"
            className="h-9 rounded-xl border border-input bg-white px-2.5 text-xs"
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
              {isPending && (
                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
              )}
              Appliquer
            </Button>
          </div>
        </form>
      )}

      {errorMessage && (
        <p className="text-xs font-medium text-red-600">{errorMessage}</p>
      )}

      {mentors.length === 0 ? (
        <div className="p-6 text-center space-y-2 bg-muted/40 rounded-2xl">
          <Users className="h-5 w-5 text-muted-foreground mx-auto" />
          <p className="text-xs font-medium text-muted-foreground">
            {hasFiltered
              ? "Aucun mentor ne correspond à ces critères."
              : "Aucun mentor disponible pour le moment."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mentors.slice(0, maxVisible).map((mentor) => {
            const initials = `${mentor.prenom?.[0] || ""}${mentor.nom?.[0] || "M"}`.toUpperCase();
            const safePhoto = sanitizeExternalUrl(mentor.photoUrl);

            return (
              <div
                key={mentor.id}
                className="p-4 rounded-2xl bg-muted/35 border border-border/60 flex flex-col justify-between gap-4 hover:border-secondary/40 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3">
                    {safePhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={safePhoto}
                        alt={`${mentor.prenom} ${mentor.nom}`}
                        className="w-10 h-10 rounded-full object-cover shrink-0 border border-border"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-foreground truncate">
                          {mentor.prenom} {mentor.nom}
                        </p>
                        {typeof mentor.scoreTotal === "number" && (
                          <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent/25 text-accent-foreground">
                            {mentor.scoreTotal}% compatible
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {mentor.fonction}
                        {mentor.organisation ? ` · ${mentor.organisation}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Justification explicite exigée par le cahier des charges (F05 — p. 9) */}
                  {mentor.justification && (
                    <p className="text-[11px] leading-relaxed font-medium text-secondary bg-secondary/5 border border-secondary/15 rounded-xl px-3 py-2">
                      {mentor.justification}
                    </p>
                  )}

                  {mentor.detailsScores && (
                    <div className="flex flex-wrap gap-1 text-[10px] text-muted-foreground">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                        Expertise {mentor.detailsScores.expertiseScore}%
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                        Objectif {mentor.detailsScores.objectiveScore}%
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-border">
                        Secteur {mentor.detailsScores.sectorScore}%
                      </span>
                    </div>
                  )}

                  {mentor.expertises.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {mentor.expertises.slice(0, 3).map((exp) => (
                        <span
                          key={exp}
                          className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-white border border-border text-foreground/80"
                        >
                          {exp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  href={ROUTES.BENEFICIARY.MENTOR_DETAIL(mentor.id)}
                  className="w-full inline-flex items-center justify-center px-4 py-2 rounded-full text-xs font-semibold text-white bg-primary hover:bg-primary/90 transition-colors"
                >
                  <span>Voir le profil</span>
                  <ArrowRight className="h-3 w-3 ml-1.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
