import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
} from "lucide-react";
import { getBeneficiaryDashboardAction } from "@/lib/actions/beneficiary";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import {
  formatOpportunityCategory,
  formatResourceType,
  formatTaskStatus,
} from "@/lib/utils/display-labels";
import {
  BeneficiaryWelcomeBanner,
  BeneficiaryStatsGrid,
  BeneficiaryActiveParcoursCard,
  BeneficiaryUpcomingSessionsCard,
  BeneficiaryRecommendedMentorsCard,
} from "@/features/beneficiary";
import { ROUTES } from "@/lib/constants";

export const instant = false;

export const metadata: Metadata = {
  title: "Tableau de Bord Bénéficiaire | ACCEENT Mentoring",
  description:
    "Suivez votre accompagnement, vos rendez-vous et vos opportunités.",
};

export default async function BeneficiaireDashboardPage() {
  const dashboardData = await getBeneficiaryDashboardAction();

  if (!dashboardData) {
    redirect(ROUTES.AUTH.LOGIN);
  }

  const hasActiveProgram = Boolean(dashboardData.activeProgram);
  const pendingTasks = dashboardData.activeProgram?.tasks ?? [];
  const sharedResources = dashboardData.activeProgram?.resources ?? [];
  const recommendedOpportunities = dashboardData.recommendedOpportunities ?? [];
  const upcomingMasterclasses = dashboardData.upcomingMasterclasses ?? [];

  return (
    <div className="space-y-6">
      <BeneficiaryWelcomeBanner
        user={dashboardData.user}
        hasCompletedDiagnosis={dashboardData.hasCompletedDiagnosis}
        diagnostic={dashboardData.diagnostic}
      />

      <BeneficiaryStatsGrid data={dashboardData} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne principale (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          <BeneficiaryActiveParcoursCard program={dashboardData.activeProgram} />

          {hasActiveProgram && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    <span>Mes prochaines étapes</span>
                  </h3>
                  <Link
                    href={ROUTES.BENEFICIARY.PARCOURS}
                    className="text-xs font-semibold text-secondary hover:underline"
                  >
                    Tout voir
                  </Link>
                </div>

                {pendingTasks.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Aucune étape en attente pour le moment.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {pendingTasks.slice(0, 3).map((task) => (
                      <li
                        key={task.id}
                        className="p-3 rounded-2xl bg-muted/40 border border-border/60 space-y-0.5"
                      >
                        <p className="text-xs font-semibold text-foreground">
                          {task.titre}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatTaskStatus(task.status)}
                          {task.echeance
                            ? ` · Pour le ${new Date(
                                task.echeance
                              ).toLocaleDateString("fr-FR")}`
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <FileText className="h-4 w-4 text-secondary" />
                    <span>Documents partagés</span>
                  </h3>
                  <Link
                    href={ROUTES.BENEFICIARY.PARCOURS}
                    className="text-xs font-semibold text-secondary hover:underline"
                  >
                    Tout voir
                  </Link>
                </div>

                {sharedResources.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Aucun document partagé pour l&apos;instant.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {sharedResources.slice(0, 3).map((res) => {
                      const safeResourceUrl = sanitizeExternalUrl(res.url);
                      return (
                        <li
                          key={res.id}
                          className="p-3 rounded-2xl bg-muted/40 border border-border/60 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {res.titre}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatResourceType(res.type)}
                            </p>
                          </div>
                          {safeResourceUrl && (
                            <a
                              href={safeResourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                            >
                              <span>Ouvrir</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}

          <BeneficiaryRecommendedMentorsCard
            mentors={dashboardData.recommendedMentors}
          />
        </div>

        {/* Colonne latérale (1/3) */}
        <div className="space-y-6">
          <BeneficiaryUpcomingSessionsCard
            sessions={dashboardData.upcomingSessions}
          />

          <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-secondary" />
                <span>Opportunités</span>
              </h3>
              <Link
                href={ROUTES.BENEFICIARY.OPPORTUNITIES}
                className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
              >
                <span>Tout voir</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recommendedOpportunities.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Aucune offre ouverte pour le moment.
              </p>
            ) : (
              <div className="space-y-2.5">
                {recommendedOpportunities.slice(0, 3).map((opp) => {
                  const safeApplyUrl = sanitizeExternalUrl(opp.lienCandidature);
                  return (
                    <div
                      key={opp.id}
                      className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-secondary/10 text-secondary">
                          {formatOpportunityCategory(opp.categorie)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Jusqu&apos;au{" "}
                          {new Date(opp.dateExpiration).toLocaleDateString(
                            "fr-FR"
                          )}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-foreground line-clamp-1">
                        {opp.titre}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="truncate">{opp.organisation}</span>
                        {safeApplyUrl && (
                          <a
                            href={safeApplyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary font-semibold hover:underline shrink-0"
                          >
                            Postuler
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                <span>Masterclasses</span>
              </h3>
              <Link
                href={ROUTES.BENEFICIARY.MASTERCLASSES}
                className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
              >
                <span>Tout voir</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {upcomingMasterclasses.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Aucune masterclass prévue prochainement.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingMasterclasses.slice(0, 3).map((mc) => (
                  <Link
                    key={mc.id}
                    href={ROUTES.BENEFICIARY.MASTERCLASSES}
                    className="block p-3.5 rounded-2xl bg-muted/40 border border-border/60 hover:border-secondary/40 transition-colors space-y-1"
                  >
                    <p className="text-xs font-bold text-foreground line-clamp-1">
                      {mc.titre}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span className="truncate">{mc.intervenant}</span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Calendar className="h-3 w-3" />
                        {new Date(mc.dateSession).toLocaleDateString("fr-FR")}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
