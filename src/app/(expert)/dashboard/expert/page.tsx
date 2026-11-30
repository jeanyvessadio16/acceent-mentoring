import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  GraduationCap,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Clock,
  User,
  Video,
} from "lucide-react";
import { getExpertWorkspaceDataAction } from "@/lib/actions/workspace";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { ROUTES } from "@/lib/constants";

export const instant = false;

export const metadata: Metadata = {
  title: "Tableau de Bord Expert | ACCEENT Mentoring",
  description: "Suivez vos séances d'accompagnement et vos masterclasses.",
};

export default async function ExpertDashboardPage() {
  const data = await getExpertWorkspaceDataAction();

  if (!data) {
    redirect(ROUTES.AUTH.LOGIN);
  }

  const upcomingSessions = data.sessions.filter(
    (s) => s.status === "SCHEDULED" || s.status === "RESCHEDULED"
  );

  const summaryCards = [
    {
      label: "Masterclasses",
      value: data.masterclasses.length,
      href: ROUTES.EXPERT.MASTERCLASSES,
      icon: GraduationCap,
      cls: "bg-secondary/10 text-secondary",
    },
    {
      label: "Séances à venir",
      value: data.upcomingSessionsCount,
      href: ROUTES.EXPERT.SESSIONS,
      icon: Calendar,
      cls: "bg-primary/10 text-primary",
    },
    {
      label: "Séances terminées",
      value: data.completedSessionsCount,
      href: ROUTES.EXPERT.SESSIONS,
      icon: CheckCircle2,
      cls: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Prochaines séances */}
        <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Prochaines séances
            </h2>
            <Link
              href={ROUTES.EXPERT.SESSIONS}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Mon agenda</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {upcomingSessions.length === 0 ? (
            <div className="p-6 text-center space-y-2 bg-muted/40 rounded-2xl">
              <Calendar className="h-5 w-5 text-muted-foreground mx-auto" />
              <p className="text-xs font-medium text-muted-foreground">
                Aucune séance planifiée pour le moment.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingSessions.slice(0, 4).map((session) => {
                const safeMeetingUrl = sanitizeExternalUrl(session.meetingUrl);
                return (
                  <div
                    key={session.id}
                    className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-bold text-foreground truncate">
                        {session.titre}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1 truncate">
                          <User className="h-3 w-3 shrink-0" />
                          {session.menteeName}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0" />
                          {new Date(session.dateDebut).toLocaleDateString(
                            "fr-FR",
                            {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </span>
                      </div>
                    </div>
                    {safeMeetingUrl && (
                      <a
                        href={safeMeetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white bg-secondary hover:bg-secondary/90 shrink-0"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>Rejoindre</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Masterclasses */}
        <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Masterclasses programmées
            </h2>
            <Link
              href={ROUTES.EXPERT.MASTERCLASSES}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Gérer</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.masterclasses.length === 0 ? (
            <div className="p-6 text-center space-y-2 bg-muted/40 rounded-2xl">
              <GraduationCap className="h-5 w-5 text-muted-foreground mx-auto" />
              <p className="text-xs font-medium text-muted-foreground">
                Aucune masterclass programmée pour le moment.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.masterclasses.slice(0, 4).map((mc) => (
                <Link
                  key={mc.id}
                  href={ROUTES.EXPERT.MASTERCLASSES}
                  className="block p-3.5 rounded-2xl bg-muted/40 border border-border/60 hover:border-secondary/40 transition-colors space-y-1"
                >
                  <p className="text-xs font-bold text-foreground truncate">
                    {mc.titre}
                  </p>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span className="truncate">{mc.categorie}</span>
                    <span>
                      {new Date(mc.dateSession).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                      })}{" "}
                      · {mc.duree} min
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
