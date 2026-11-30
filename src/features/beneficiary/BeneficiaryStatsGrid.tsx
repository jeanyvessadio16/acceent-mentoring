import { Users, Calendar, Compass, CheckCircle2 } from "lucide-react";
import type { BeneficiaryDashboardData } from "@/types";

interface BeneficiaryStatsGridProps {
  data: BeneficiaryDashboardData;
}

export function BeneficiaryStatsGrid({ data }: BeneficiaryStatsGridProps) {
  const cards = [
    {
      title: "Mentors actifs",
      value: data.activeProgramsCount.toString(),
      icon: Users,
      color: "text-secondary",
      bgLight: "bg-secondary/10",
    },
    {
      title: "Prochains rendez-vous",
      value: data.upcomingSessionsCount.toString(),
      icon: Calendar,
      color: "text-primary",
      bgLight: "bg-primary/10",
    },
    {
      title: "Progression",
      value: `${data.averageProgress}%`,
      icon: Compass,
      color: "text-secondary",
      bgLight: "bg-accent/20",
      isProgress: true,
      progressValue: data.averageProgress,
    },
    {
      title: "Séances terminées",
      value: data.completedSessionsCount.toString(),
      icon: CheckCircle2,
      color: "text-emerald-600",
      bgLight: "bg-emerald-50",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="p-5 rounded-2xl bg-white border border-border/80 shadow-2xs flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {card.title}
              </span>
              <div className={`p-2 rounded-xl ${card.bgLight} ${card.color}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {card.value}
              </p>
              {card.isProgress && (
                <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-secondary h-full rounded-full transition-all duration-500"
                    style={{ width: `${card.progressValue}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
