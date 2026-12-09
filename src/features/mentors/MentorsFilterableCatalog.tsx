"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  Globe,
  MapPin,
  Users,
} from "lucide-react";

import {
  searchMentorsApiAction,
  type MentorSearchFilter,
  type MentorSearchResultItem,
} from "@/lib/actions/mentoring";
import { MentorSearchFilterForm } from "@/components/forms/MentorSearchFilterForm";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";

interface MentorsFilterableCatalogProps {
  initialMentors: MentorSearchResultItem[];
  mode: "beneficiary" | "public";
}

function getMentorDisplay(mentor: MentorSearchResultItem) {
  const prenom = mentor.user?.prenom ?? mentor.prenom ?? "";
  const nom = mentor.user?.nom ?? mentor.nom ?? "";
  const pays = mentor.user?.pays ?? mentor.pays ?? "";
  const ville = mentor.user?.profile?.ville ?? mentor.ville ?? "";
  const locationLabel = [ville, pays].filter(Boolean).join(", ");
  const fullName = `${prenom} ${nom}`.trim() || "Mentor ACCEENT";
  const initials =
    `${prenom[0] ?? ""}${nom[0] ?? "M"}`.toUpperCase() || "M";
  return { fullName, initials, pays, ville, locationLabel };
}

export function MentorsFilterableCatalog({
  initialMentors,
  mode,
}: MentorsFilterableCatalogProps) {
  const [mentors, setMentors] =
    useState<MentorSearchResultItem[]>(initialMentors);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasFiltered, setHasFiltered] = useState(false);
  const [isPending, startTransition] = useTransition();

  function runSearch(nextFilter: MentorSearchFilter) {
    setErrorMessage(null);
    startTransition(async () => {
      const response = await searchMentorsApiAction(nextFilter);
      if (!response.ok) {
        setErrorMessage(
          response.error ?? "Erreur lors de la recherche de mentors."
        );
        return;
      }
      setMentors(response.data);
      setHasFiltered(true);
    });
  }

  function handleReset() {
    setErrorMessage(null);
    setHasFiltered(false);
    setMentors(initialMentors);
  }

  return (
    <div className="space-y-6">
      <MentorSearchFilterForm
        totalDisplayed={mentors.length}
        hasFiltered={hasFiltered}
        isPending={isPending}
        onSearch={runSearch}
        onReset={handleReset}
      />

      {errorMessage && (
        <p className="text-xs font-medium text-red-600">{errorMessage}</p>
      )}

      {mentors.length === 0 ? (
        <div className="bg-white rounded-3xl border border-border p-10 text-center space-y-3">
          <Users className="h-10 w-10 text-muted-foreground mx-auto" />
          <h2 className="text-lg font-bold text-foreground">
            Aucun mentor trouvé
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Aucun profil ne correspond à vos critères actuels. Élargissez vos
            filtres pour découvrir davantage de mentors disponibles.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mentors.map((mentor) => {
            const { fullName, initials, locationLabel } =
              getMentorDisplay(mentor);
            const safePhotoUrl = sanitizeExternalUrl(mentor.photoUrl);
            const detailHref =
              mode === "beneficiary"
                ? `/beneficiary/mentors/${mentor.id}`
                : `/mentors/${mentor.id}`;

            return (
              <article
                key={mentor.id}
                className="bg-white rounded-3xl border border-border shadow-xs overflow-hidden flex flex-col hover:border-primary/40 hover:shadow-md transition-all"
              >
                <div className="relative h-52 w-full bg-slate-100 overflow-hidden shrink-0">
                  {safePhotoUrl ? (
                    <img
                      src={safePhotoUrl}
                      alt={fullName}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-primary to-primary/80 text-white font-bold text-4xl flex items-center justify-center">
                      {initials}
                    </div>
                  )}
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold shadow-xs backdrop-blur-xs ${
                      mentor.isAvailable
                        ? "bg-emerald-50/95 text-emerald-700 border border-emerald-200/80"
                        : "bg-slate-100/95 text-slate-700 border border-slate-200/80"
                    }`}
                  >
                    {mentor.isAvailable
                      ? "Disponible"
                      : "Temporairement indisponible"}
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <h2 className="text-lg font-bold text-foreground truncate">
                        {fullName}
                      </h2>
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Briefcase className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="truncate">
                          {mentor.fonction}
                          {mentor.organisation
                            ? ` · ${mentor.organisation}`
                            : ""}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground pt-0.5">
                        {locationLabel && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {locationLabel}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Award className="h-3 w-3 text-secondary" />
                          {mentor.anneesExperience ?? 0} ans d&apos;exp.
                        </span>
                      </div>
                    </div>

                    {mentor.biographie && (
                      <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                        {mentor.biographie}
                      </p>
                    )}

                    {(mentor.expertises ?? []).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {(mentor.expertises ?? []).slice(0, 4).map((exp) => (
                          <span
                            key={exp}
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-primary/8 text-primary"
                          >
                            {exp}
                          </span>
                        ))}
                      </div>
                    )}

                    {(mentor.langues ?? []).length > 0 && (
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <Globe className="h-3.5 w-3.5 shrink-0" />
                        <span>{(mentor.langues ?? []).join(", ")}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-border/70 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold text-secondary">
                      {mentor.typesMentoring === "COLLECTIF"
                        ? "Mentoring collectif"
                        : mentor.typesMentoring === "LES_DEUX"
                        ? "Individuel & Collectif"
                        : "Mentoring individuel"}
                    </span>
                    <div className="flex items-center gap-2">
                      {mode === "beneficiary" && mentor.isAvailable && (
                        <Link
                          href={`/beneficiary/request/${mentor.userId}`}
                          className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/20 transition-colors"
                        >
                          Demander
                        </Link>
                      )}
                      <Link
                        href={detailHref}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-primary text-white hover:bg-primary/90 transition-colors"
                      >
                        <span>Voir le profil</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
