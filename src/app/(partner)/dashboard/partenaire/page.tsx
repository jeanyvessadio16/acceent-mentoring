import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Briefcase,
  Users,
  Route,
  HeartHandshake,
  ArrowRight,
  Calendar,
} from "lucide-react";
import { getPartnerWorkspaceDataAction } from "@/lib/actions/workspace";
import { formatOpportunityCategory } from "@/lib/utils/display-labels";
import { ROUTES } from "@/lib/constants";

export const instant = false;

export const metadata: Metadata = {
  title: "Tableau de Bord Partenaire | ACCEENT Mentoring",
  description: "Suivez vos offres publiées et les chiffres clés d'impact.",
};

export default async function PartenaireDashboardPage() {
  const data = await getPartnerWorkspaceDataAction();

  if (!data) {
    redirect(ROUTES.AUTH.LOGIN);
  }

  const summaryCards = [
    {
      label: "Offres actives",
      value: data.activeOpportunitiesCount.toString(),
      href: ROUTES.PARTNER.OPPORTUNITIES,
      icon: Briefcase,
      cls: "bg-secondary/10 text-secondary",
    },
    {
      label: "Bénéficiaires",
      value: data.stats.totalBeneficiaries.toLocaleString("fr-FR"),
      href: ROUTES.PARTNER.IMPACT,
      icon: Users,
      cls: "bg-primary/10 text-primary",
    },
    {
      label: "Parcours en cours",
      value: data.stats.activePrograms.toLocaleString("fr-FR"),
      href: ROUTES.PARTNER.IMPACT,
      icon: Route,
      cls: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Part de femmes",
      value: `${data.stats.demographics.femalePercentage}%`,
      href: ROUTES.PARTNER.IMPACT,
      icon: HeartHandshake,
      cls: "bg-accent/25 text-accent-foreground",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="p-5 rounded-2xl bg-white border border-border/80 shadow-2xs hover:border-secondary/40 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {card.label}
                </span>
                <div className={`p-2 rounded-xl ${card.cls}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {card.value}
              </p>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Opportunités publiées
            </h2>
            <Link
              href={ROUTES.PARTNER.OPPORTUNITIES}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Gérer les offres</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.opportunities.length === 0 ? (
            <div className="p-8 text-center space-y-2 bg-muted/40 rounded-2xl">
              <Briefcase className="h-6 w-6 text-muted-foreground mx-auto" />
              <p className="text-xs font-medium text-muted-foreground">
                Aucune offre publiée pour le moment.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.opportunities.slice(0, 4).map((opp) => (
                <Link
                  key={opp.id}
                  href={ROUTES.PARTNER.OPPORTUNITIES}
                  className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 hover:border-secondary/40 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-bold text-foreground truncate">
                      {opp.titre}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {opp.organisation} · {formatOpportunityCategory(opp.categorie)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground shrink-0">
                    <Calendar className="h-3 w-3" />
                    {new Date(opp.dateExpiration).toLocaleDateString("fr-FR")}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4 self-start">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Inclusion</h2>
            <Link
              href={ROUTES.PARTNER.IMPACT}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Détails</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {[
              {
                label: "Femmes accompagnées",
                pct: data.stats.demographics.femalePercentage,
              },
              {
                label: "Zones rurales",
                pct: data.stats.demographics.ruralPercentage,
              },
              {
                label: "Situation de handicap",
                pct: data.stats.demographics.sdhPercentage,
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-bold text-foreground">{row.pct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-secondary rounded-full"
                    style={{ width: `${Math.min(100, Math.max(0, row.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
