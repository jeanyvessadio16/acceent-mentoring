import Link from "next/link";
import { Calendar, Clock, Video, ArrowRight, User } from "lucide-react";
import { ROUTES } from "@/lib/constants";
import { sanitizeExternalUrl } from "@/lib/utils/url-safety";
import type { BeneficiaryDashboardData } from "@/types";

interface BeneficiaryUpcomingSessionsCardProps {
  sessions: BeneficiaryDashboardData["upcomingSessions"];
}

export function BeneficiaryUpcomingSessionsCard({
  sessions,
}: BeneficiaryUpcomingSessionsCardProps) {
  return (
    <div className="p-6 rounded-3xl bg-white border border-border/80 shadow-2xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-foreground">
          Prochains rendez-vous
        </h3>

        <Link
          href={ROUTES.BENEFICIARY.SESSIONS}
          className="text-xs font-semibold text-secondary hover:underline inline-flex items-center gap-1"
        >
          <span>Mon agenda</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {sessions.length === 0 ? (
        <div className="p-6 text-center space-y-2 bg-muted/40 rounded-2xl">
          <Calendar className="h-5 w-5 text-muted-foreground mx-auto" />
          <p className="text-xs font-medium text-muted-foreground">
            Aucun rendez-vous prévu pour le moment.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sessions.slice(0, 3).map((session) => {
            const startDate = new Date(session.dateDebut);
            const dateStr = startDate.toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "short",
            });
            const timeStr = startDate.toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            });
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
                      {session.mentorName}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 shrink-0" />
                      {dateStr} à {timeStr}
                    </span>
                  </div>
                </div>

                {safeMeetingUrl && (
                  <a
                    href={safeMeetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-white bg-secondary hover:bg-secondary/90 transition-colors shrink-0"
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
  );
}
