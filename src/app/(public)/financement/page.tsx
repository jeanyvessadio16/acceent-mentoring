import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  Building2,
  Calendar,
  ExternalLink,
  Landmark,
  MapPin,
} from "lucide-react";

import { apiRequest } from "@/lib/api/server-client";
import { ROUTES } from "@/lib/constants";
import { formatOpportunityCategory } from "@/lib/utils/display-labels";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";

export const instant = false;

export const metadata: Metadata = {
  title: "Financement de projets | ACCEENT Mentoring",
  description:
    "Découvrez les appels à projets, subventions et programmes de financement sélectionnés pour concrétiser vos initiatives avec ACCEENT Mentoring.",
};

interface PublicFundingOpportunity {
  id: string;
  titre: string;
  organisation: string;
  categorie: string;
  description: string;
  localisation: string | null;
  typeContrat: string | null;
  lienCandidature: string;
  dateExpiration: string;
  status: string;
}

export default async function PublicProjectFundingPage() {
  await connection();

  const [fundingRes, projectCallsRes] = await Promise.all([
    apiRequest<{ data: PublicFundingOpportunity[] }>("/opportunities", {
      auth: false,
      query: { categorie: "FINANCEMENT", status: "ACTIVE", limit: 50 },
    }),
    apiRequest<{ data: PublicFundingOpportunity[] }>("/opportunities", {
      auth: false,
      query: { categorie: "APPEL_PROJETS", status: "ACTIVE", limit: 50 },
    }),
  ]);

  const combined = [
    ...(fundingRes.data?.data ?? []),
    ...(projectCallsRes.data?.data ?? []),
  ];

  const uniqueOpportunities = Array.from(
    new Map(combined.map((item) => [item.id, item])).values()
  ).sort((a, b) => {
    const timeA = a.dateExpiration ? new Date(a.dateExpiration).getTime() : Number.MAX_SAFE_INTEGER;
    const timeB = b.dateExpiration ? new Date(b.dateExpiration).getTime() : Number.MAX_SAFE_INTEGER;
    return timeA - timeB;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* En-tête Financement de projets */}
      <section className="bg-primary text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white">
              <Landmark className="h-3.5 w-3.5 text-accent" />
              Subventions, dotations &amp; appels à projets
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Financement de projets
            </h1>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">
              Explorez les programmes de financement, subventions et appels à
              projets ouverts pour accélérer le lancement ou le développement de
              votre projet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2 rounded-2xl bg-white/10 text-xs font-semibold">
              {uniqueOpportunities.length} programme
              {uniqueOpportunities.length > 1 ? "s" : ""} actif
              {uniqueOpportunities.length > 1 ? "s" : ""}
            </div>
            <Link
              href={ROUTES.AUTH.REGISTER}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold bg-accent text-slate-950 hover:bg-accent/90 transition-colors"
            >
              <span>Être accompagné</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Liste des programmes de financement */}
      <section className="max-w-6xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {uniqueOpportunities.length === 0 ? (
          <div className="bg-white rounded-3xl border border-border p-10 text-center space-y-5">
            <Landmark className="h-10 w-10 text-secondary mx-auto" />
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-foreground">
                Aucun appel à financement actif pour le moment
              </h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                De nouveaux appels à projets et programmes de subvention seront
                bientôt publiés. En attendant, consultez toutes nos opportunités
                ou préparez votre dossier avec un mentor.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href={ROUTES.OPPORTUNITIES_CATALOG}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold border border-border bg-white text-foreground hover:bg-slate-50 transition-colors"
              >
                <span>Voir toutes les opportunités</span>
              </Link>
              <Link
                href={ROUTES.AUTH.REGISTER}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-semibold bg-primary text-white hover:bg-primary/90 transition-colors"
              >
                <span>Créer un compte bénéficiaire</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {uniqueOpportunities.map((opp) => {
              const safeApplyUrl = sanitizeExternalUrl(opp.lienCandidature);
              const expirationDate = opp.dateExpiration
                ? new Date(opp.dateExpiration).toLocaleDateString("fr-FR")
                : null;

              return (
                <article
                  key={opp.id}
                  className="bg-white rounded-3xl border border-border shadow-xs p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                        {formatOpportunityCategory(opp.categorie)}
                      </span>
                      {opp.typeContrat && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                          {opp.typeContrat}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h2 className="text-lg font-bold text-foreground">
                        {opp.titre}
                      </h2>
                      <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 text-primary" />
                          {opp.organisation}
                        </span>
                        {opp.localisation && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {opp.localisation}
                          </span>
                        )}
                      </p>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-4 leading-relaxed">
                      {opp.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-border/70 flex flex-wrap items-center justify-between gap-3">
                    {expirationDate ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 text-secondary" />
                        <span>Date limite : {expirationDate}</span>
                      </span>
                    ) : (
                      <span />
                    )}

                    {safeApplyUrl ? (
                      <a
                        href={safeApplyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-primary text-white hover:bg-primary/90 transition-colors"
                      >
                        <span>Postuler</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Link
                        href={ROUTES.AUTH.LOGIN}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-secondary text-white hover:bg-secondary/90 transition-colors"
                      >
                        <span>Se connecter pour voir</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
