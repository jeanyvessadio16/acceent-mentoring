import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Compass, Route } from "lucide-react";

import { getActiveMentorsCatalogAction } from "@/lib/actions/beneficiary";
import { getMyDiagnosticAction } from "@/lib/actions/diagnostic";
import {
  getMatchingRecommendationsAction,
  type MentorSearchResultItem,
} from "@/lib/actions/mentoring";
import {
  BeneficiaryRecommendedMentorsCard,
  mapRecommendationsToDashboardItems,
} from "@/features/beneficiary/BeneficiaryRecommendedMentorsCard";
import { MentorsFilterableCatalog } from "@/features/mentors/MentorsFilterableCatalog";
import { ROUTES } from "@/lib/constants";

export const instant = false;

export const metadata: Metadata = {
  title: "Catalogue des Mentors | Espace Bénéficiaire ACCEENT Mentoring",
  description:
    "Consultez vos mentors recommandés et filtrez le catalogue par secteur, expertise, pays, ville, langue et format.",
};

export default async function BeneficiaryMentorsPage() {
  const [catalog, diagnostic] = await Promise.all([
    getActiveMentorsCatalogAction(),
    getMyDiagnosticAction(),
  ]);

  const recommendationsRes = diagnostic?.isCompleted
    ? await getMatchingRecommendationsAction()
    : { ok: true, data: [] };

  const recommendedMentors = recommendationsRes.ok
    ? mapRecommendationsToDashboardItems(recommendationsRes.data)
    : [];

  const initialMentors: MentorSearchResultItem[] = catalog.map((m) => ({
    id: m.id,
    userId: m.userId,
    nom: m.nom,
    prenom: m.prenom,
    pays: m.pays,
    fonction: m.fonction,
    organisation: m.organisation,
    anneesExperience: m.anneesExperience,
    expertises: m.expertises,
    secteurs: m.secteurs,
    langues: m.langues,
    typesMentoring: m.typesMentoring,
    disponibilites: m.disponibilites,
    biographie: m.biographie,
    photoUrl: m.photoUrl,
    isAvailable: m.isAvailable,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/dashboard/beneficiaire"
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Retour au tableau de bord</span>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">
            Mentors recommandés &amp; Catalogue
          </h1>
          <p className="text-sm text-muted-foreground">
            Découvrez les mentors correspondant à votre diagnostic ou filtrez
            l&apos;ensemble de l&apos;annuaire par expertise, secteur, ville ou format.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Link
            href={ROUTES.DASHBOARDS.DIAGNOSTIC}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-secondary/10 text-secondary hover:bg-secondary/15 transition-colors"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>
              {diagnostic?.isCompleted
                ? "Mon diagnostic"
                : "Faire mon diagnostic"}
            </span>
          </Link>

          <Link
            href={ROUTES.BENEFICIARY.PARCOURS}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/15 transition-colors"
          >
            <Route className="h-3.5 w-3.5" />
            <span>Mes demandes &amp; parcours</span>
          </Link>
        </div>
      </div>

      {diagnostic?.isCompleted ? (
        <BeneficiaryRecommendedMentorsCard
          mentors={recommendedMentors}
          maxVisible={12}
          showCatalogLink={false}
        />
      ) : (
        <div className="p-5 rounded-3xl bg-primary/5 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-foreground">
              Activez vos recommandations personnalisées (F04 / F05)
            </h2>
            <p className="text-xs text-muted-foreground">
              Complétez votre diagnostic d&apos;orientation pour classer les mentors selon votre objectif, vos compétences et vos disponibilités.
            </p>
          </div>
          <Link
            href={ROUTES.DASHBOARDS.DIAGNOSTIC}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-secondary hover:bg-secondary/90 shrink-0 self-start sm:self-auto"
          >
            Lancer mon diagnostic
          </Link>
        </div>
      )}

      <MentorsFilterableCatalog
        initialMentors={initialMentors}
        mode="beneficiary"
      />
    </div>
  );
}
