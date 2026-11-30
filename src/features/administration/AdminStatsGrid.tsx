import Link from "next/link";
import { Users, UserCheck, Compass, CheckCircle2 } from "lucide-react";
import { ROUTES } from "@/lib/constants";
import type { AdminDashboardStats } from "@/types";

interface AdminStatsGridProps {
  stats: AdminDashboardStats;
}

export function AdminStatsGrid({ stats }: AdminStatsGridProps) {
  const statCards = [
    {
      title: "Membres inscrits",
      value: stats.totalUsers.toLocaleString("fr-FR"),
      href: ROUTES.ADMIN.USERS,
      icon: Users,
      color: "text-primary",
      bgLight: "bg-primary/10",
    },
    {
      title: "Dossiers à valider",
      value: stats.pendingValidations.toString(),
      href: ROUTES.ADMIN.VALIDATIONS,
      icon: UserCheck,
      color: "text-secondary",
      bgLight: "bg-accent/25",
    },
    {
      title: "Parcours en cours",
      value: stats.activePrograms.toString(),
      href: ROUTES.ADMIN.SUPERVISION,
      icon: Compass,
      color: "text-secondary",
      bgLight: "bg-secondary/10",
    },
    {
      title: "Séances terminées",
      value: stats.completedSessions.toString(),
      href: ROUTES.ADMIN.ANALYTICS,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bgLight: "bg-emerald-50",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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

            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {card.value}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
