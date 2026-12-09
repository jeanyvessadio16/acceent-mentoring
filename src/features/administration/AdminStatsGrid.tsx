import Link from "next/link";
import {
  Users,
  UserCheck,
  UserPlus,
  Award,
  Inbox,
  Compass,
  CheckCircle2,
  Star,
} from "lucide-react";
import { ROUTES } from "@/lib/constants";
import type { AdminDashboardStats } from "@/types";

interface AdminStatsGridProps {
  stats: AdminDashboardStats;
}

export function AdminStatsGrid({ stats }: AdminStatsGridProps) {
  const activeUsersCount = stats.activeUsers ?? stats.totalUsers;
  const newUsersLast30Days = stats.newUsersLast30Days ?? 0;
  const activeMentorsCount = stats.activeMentorsCount ?? stats.totalMentors;
  const totalRequestsCount = stats.totalRequestsCount ?? 0;
  const pendingRequestsCount = stats.pendingRequestsCount ?? 0;
  const completedProgramsCount = stats.completedProgramsCount ?? 0;
  const totalSessionsCount = stats.totalSessionsCount ?? stats.completedSessions;

  const statCards = [
    {
      title: "Utilisateurs actifs",
      value: activeUsersCount.toLocaleString("fr-FR"),
      subtitle: `sur ${stats.totalUsers.toLocaleString("fr-FR")} inscrits`,
      href: ROUTES.ADMIN.USERS,
      icon: Users,
      color: "text-primary",
      bgLight: "bg-primary/10",
    },
    {
      title: "Nouveaux inscrits (30 j)",
      value: newUsersLast30Days.toLocaleString("fr-FR"),
      subtitle: "30 derniers jours",
      href: ROUTES.ADMIN.USERS,
      icon: UserPlus,
      color: "text-secondary",
      bgLight: "bg-secondary/10",
    },
    {
      title: "Mentors actifs",
      value: activeMentorsCount.toLocaleString("fr-FR"),
      subtitle: `sur ${stats.totalMentors.toLocaleString("fr-FR")} mentors`,
      href: ROUTES.ADMIN.USERS,
      icon: Award,
      color: "text-primary",
      bgLight: "bg-primary/10",
    },
    {
      title: "Dossiers à valider",
      value: stats.pendingValidations.toLocaleString("fr-FR"),
      subtitle: "En attente de revue",
      href: ROUTES.ADMIN.VALIDATIONS,
      icon: UserCheck,
      color: "text-secondary",
      bgLight: "bg-accent/25",
    },
    {
      title: "Demandes de mentoring",
      value: totalRequestsCount.toLocaleString("fr-FR"),
      subtitle: `${pendingRequestsCount.toLocaleString("fr-FR")} en attente`,
      href: ROUTES.ADMIN.SUPERVISION,
      icon: Inbox,
      color: "text-amber-600",
      bgLight: "bg-amber-50",
    },
    {
      title: "Parcours en cours",
      value: stats.activePrograms.toLocaleString("fr-FR"),
      subtitle: `${completedProgramsCount.toLocaleString("fr-FR")} terminés`,
      href: ROUTES.ADMIN.SUPERVISION,
      icon: Compass,
      color: "text-secondary",
      bgLight: "bg-secondary/10",
    },
    {
      title: "Sessions terminées",
      value: stats.completedSessions.toLocaleString("fr-FR"),
      subtitle: `sur ${totalSessionsCount.toLocaleString("fr-FR")} au total`,
      href: ROUTES.ADMIN.ANALYTICS,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bgLight: "bg-emerald-50",
    },
    {
      title: "Satisfaction",
      value: `${stats.satisfactionRate}%`,
      subtitle:
        stats.averageSatisfactionRating != null
          ? `${stats.averageSatisfactionRating.toFixed(1)} / 5 en moyenne`
          : "Évaluations sessions",
      href: ROUTES.ADMIN.ANALYTICS,
      icon: Star,
      color: "text-amber-600",
      bgLight: "bg-amber-50",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {statCards.map((card) => {
        const Icon = card.icon;
        return (
          <Link
            key={card.title}
            href={card.href}
            className="p-5 rounded-2xl bg-white border border-border/80 shadow-2xs hover:border-secondary/40 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {card.title}
              </span>
              <div className={`p-2 rounded-xl ${card.bgLight} ${card.color}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>

            <div className="space-y-0.5">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {card.value}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {card.subtitle}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
