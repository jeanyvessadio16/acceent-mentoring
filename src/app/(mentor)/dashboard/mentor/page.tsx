import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Inbox,
  MessageSquare,
  Users,
  Calendar,
  CheckSquare,
  Clock,
  ArrowRight,
  Video,
  User,
} from "lucide-react";
import { getMentorWorkspaceDataAction } from "@/lib/actions/workspace";
import { ROUTES } from "@/lib/constants";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import { formatValidationStatus } from "@/lib/utils/display-labels";
import { SessionsScheduleCalendar } from "@/features/sessions/SessionsScheduleCalendar";

export const instant = false;

export const metadata: Metadata = {
  title: "Tableau de Bord Mentor | ACCEENT Mentoring",
  description: "Suivez vos mentorés, vos demandes et vos prochains rendez-vous.",
};

export default async function MentorDashboardPage() {
  const data = await getMentorWorkspaceDataAction();

  if (!data) {
    redirect(ROUTES.AUTH.LOGIN);
  }

  const statutValidation = data.mentorProfile?.statutValidation || "PENDING";
  const isActiveMentor = statutValidation === "ACTIVE";

  const summaryCards = [
    {
      label: "Mentorés suivis",
      value: data.activeProgramsCount,
      href: ROUTES.MENTOR.PARCOURS,
      icon: Users,
      cls: "bg-secondary/10 text-secondary",
    },
    {
      label: "Demandes reçues",
      value: data.pendingRequestsCount,
      href: ROUTES.MENTOR.REQUESTS,
      icon: Inbox,
      cls: "bg-accent/25 text-accent-foreground",
    },
    {
      label: "Rendez-vous prévus",
      value: data.upcomingSessions.length,
      href: ROUTES.MENTOR.CALENDAR,
      icon: Calendar,
      cls: "bg-primary/10 text-primary",
    },
    {
      label: "Tâches ouvertes",
      value: data.openTasksCount,
      href: ROUTES.MENTOR.PARCOURS,
      icon: CheckSquare,
      cls: "bg-amber-50 text-amber-600",
    },
    {
      label: "Messages non lus",
      value: data.unreadMessagesCount,
      href: ROUTES.MENTOR.MESSAGES,
      icon: MessageSquare,
      cls: "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <div className="space-y-6">
      {!isActiveMentor && (
        <div className="p-4 sm:p-5 rounded-2xl bg-primary/5 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0">
              <Clock className="h-5 w-5 text-primary" />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-foreground">
                Profil mentor : {formatValidationStatus(statutValidation)}
              </h2>
              <p className="text-xs text-muted-foreground max-w-xl">
                {data.mentorProfile
                  ? "Votre dossier est en cours de vérification par l'équipe ACCEENT."
                  : "Complétez votre profil professionnel pour soumettre votre candidature."}
              </p>
            </div>
          </div>

          <Link
            href={ROUTES.MENTOR.APPLICATION}
            className="inline-flex items-center justify-center px-4 py-2 rounded-full text-xs font-semibold text-accent-foreground bg-accent hover:bg-accent/90 transition-colors shrink-0 self-start sm:self-center"
          >
            <span>Voir le suivi</span>
            <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Link>
        </div>
      )}

      {/* 5 chiffres clés cliquables */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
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

      {/* 2 colonnes : Mentorés & Prochains rendez-vous */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Mes mentorés
            </h2>
            <Link
              href={ROUTES.MENTOR.PARCOURS}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Tous les parcours</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.programs.length === 0 ? (
            <div className="p-8 text-center space-y-2 bg-muted/40 rounded-2xl">
              <Users className="h-6 w-6 text-muted-foreground mx-auto" />
              <p className="text-xs font-medium text-muted-foreground">
                Aucun mentoré actif pour le moment.
              </p>
              {data.pendingRequestsCount > 0 && (
                <Link
                  href={ROUTES.MENTOR.REQUESTS}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline"
                >
                  <span>Consulter mes demandes en attente</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {data.programs.slice(0, 5).map((program) => (
                <Link
                  key={program.id}
                  href={ROUTES.MENTOR.PARCOURS}
                  className="block p-4 rounded-2xl bg-muted/35 border border-border/60 hover:border-secondary/40 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground truncate">
                        {program.menteeName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {program.titre}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-secondary shrink-0">
                      {program.progression}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(0, program.progression))}%`,
                      }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4 self-start">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Prochains rendez-vous
            </h2>
            <Link
              href={ROUTES.MENTOR.CALENDAR}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Mon agenda</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.upcomingSessions.length === 0 ? (
            <div className="p-6 text-center space-y-2 bg-muted/40 rounded-2xl">
              <Calendar className="h-5 w-5 text-muted-foreground mx-auto" />
              <p className="text-xs font-medium text-muted-foreground">
                Aucune séance prévue prochainement.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.upcomingSessions.slice(0, 4).map((session) => {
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
                        <span>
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
      </div>

      {/* Tâches à suivre & Aperçu calendrier */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4 self-start">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Tâches à suivre
            </h2>
            <Link
              href={ROUTES.MENTOR.PARCOURS}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Voir tout</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.openTasks.length === 0 ? (
            <div className="p-6 text-center space-y-2 bg-muted/40 rounded-2xl">
              <CheckSquare className="h-5 w-5 text-muted-foreground mx-auto" />
              <p className="text-xs font-medium text-muted-foreground">
                Aucune tâche ouverte dans vos parcours actifs.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.openTasks.slice(0, 6).map((task) => (
                <Link
                  key={task.id}
                  href={ROUTES.MENTOR.PARCOURS}
                  className="block p-3.5 rounded-2xl bg-muted/40 border border-border/60 hover:border-secondary/40 transition-colors space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-foreground line-clamp-2">
                      {task.titre}
                    </p>
                    <span
                      className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        task.status === "IN_PROGRESS"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {task.status === "IN_PROGRESS" ? "En cours" : "À faire"}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {task.menteeName} · {task.programTitle}
                  </p>
                  {task.echeance && (
                    <p className="text-[11px] text-secondary font-medium">
                      Échéance :{" "}
                      {new Date(task.echeance).toLocaleDateString("fr-FR", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Mon calendrier
            </h2>
            <Link
              href={ROUTES.MENTOR.CALENDAR}
              className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
            >
              <span>Gérer mon agenda</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <SessionsScheduleCalendar
            sessions={data.sessions}
            slots={data.availabilitySlots}
            viewerRole="mentor"
            defaultView="month-agenda"
            compact
          />
        </div>
      </div>
    </div>
  );
}
