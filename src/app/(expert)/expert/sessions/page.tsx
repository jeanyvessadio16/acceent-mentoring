import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, GraduationCap } from "lucide-react";

import { getGoogleCalendarStatusAction } from "@/lib/actions/google-calendar";
import {
  getMySlotsAction,
  listSessionsAction,
} from "@/lib/actions/sessions";
import { GoogleCalendarSyncBanner } from "@/features/sessions/GoogleCalendarSyncBanner";
import { MentorCalendarClient } from "@/features/sessions/MentorCalendarClient";
import { ROUTES } from "@/lib/constants";

export const instant = false;

export const metadata: Metadata = {
  title: "Mes Sessions & Disponibilités | Espace Expert ACCEENT",
  description:
    "Configurez vos créneaux d'intervention, pilotez vos sessions techniques et synchronisez votre Google Agenda.",
};

export default async function ExpertSessionsPage() {
  const [slotsRes, sessionsRes, calendarStatus] = await Promise.all([
    getMySlotsAction(),
    listSessionsAction(),
    getGoogleCalendarStatusAction(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href={ROUTES.EXPERT.DASHBOARD}
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Retour au tableau de bord expert</span>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">
            Mes Sessions &amp; Disponibilités d&apos;Expertise
          </h1>
          <p className="text-sm text-muted-foreground">
            Définissez vos créneaux de consultation individuelle, reprogrammez ou
            clôturez vos interventions et synchronisez Google Meet.
          </p>
        </div>

        <Link
          href={ROUTES.EXPERT.MASTERCLASSES}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/15 transition-colors self-start sm:self-auto"
        >
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Mes Masterclasses</span>
        </Link>
      </div>

      <GoogleCalendarSyncBanner
        initialStatus={calendarStatus}
        returnTo="/expert/sessions"
      />

      <MentorCalendarClient
        initialSlots={slotsRes.data}
        initialSessions={sessionsRes.data}
      />
    </div>
  );
}
