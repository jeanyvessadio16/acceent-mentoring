import type { Metadata } from "next";
import {
  getAdminStatsAction,
  getPendingValidationsAction,
  getRecentAdminActivitiesAction,
} from "@/lib/actions/admin";
import {
  AdminStatsGrid,
  PendingValidationsTable,
  PlatformAnalyticsCharts,
  RecentActivityFeed,
} from "@/features/administration";

export const instant = false;

export const metadata: Metadata = {
  title: "Tableau de Bord Administrateur | ACCEENT Mentoring",
  description: "Vue d'ensemble des comptes à valider, de l'activité et des indicateurs.",
};

export default async function AdminDashboardPage() {
  const [stats, pendingValidations, recentActivities] = await Promise.all([
    getAdminStatsAction(),
    getPendingValidationsAction(),
    getRecentAdminActivitiesAction(),
  ]);

  return (
    <div className="space-y-6">
      <AdminStatsGrid stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PendingValidationsTable initialItems={pendingValidations} />
        </div>
        <div>
          <RecentActivityFeed activities={recentActivities} />
        </div>
      </div>

      <PlatformAnalyticsCharts stats={stats} variant="compact" />
    </div>
  );
}
