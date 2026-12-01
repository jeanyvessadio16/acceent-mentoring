import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BarChart3 } from "lucide-react";
import { getPartnerWorkspaceDataAction } from "@/lib/actions/workspace";
import {
  DemographicDistributionCard,
  PlatformAnalyticsCharts,
} from "@/features/administration";
import { ROUTES } from "@/lib/constants";

export const instant = false;

export const metadata: Metadata = {
  title: "Impact & Statistiques | Espace Partenaire ACCEENT Mentoring",
  description: "Chiffres clés d'impact et d'inclusion de la plateforme.",
};

export default async function PartnerImpactPage() {
  const data = await getPartnerWorkspaceDataAction();

  if (!data) {
    redirect(ROUTES.AUTH.LOGIN);
  }

  const { stats } = data;

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-secondary" />
          <span>Impact &amp; Inclusion</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Suivi des bénéficiaires accompagnés, des parcours et de la diversité.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Bénéficiaires", value: stats.totalBeneficiaries },
          { label: "Mentors engagés", value: stats.totalMentors },
          { label: "Partenaires", value: stats.totalPartners },
          { label: "Parcours en cours", value: stats.activePrograms },
          { label: "Séances terminées", value: stats.completedSessions },
        ].map((item) => (
          <div
            key={item.label}
            className="p-5 rounded-2xl bg-white border border-border/80 shadow-2xs space-y-2"
          >
            <span className="text-xs font-medium text-muted-foreground">
              {item.label}
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {item.value.toLocaleString("fr-FR")}
            </p>
          </div>
        ))}
      </div>

      <PlatformAnalyticsCharts
        stats={stats}
        variant="compact"
        showInclusionChart
      />

      <DemographicDistributionCard demographics={stats.demographics} />
    </div>
  );
}
