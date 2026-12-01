"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { apiRequest } from "@/lib/api/server-client";
import type { MentorshipSessionApiItem } from "./sessions";

export interface GoogleCalendarStatus {
  configured: boolean;
  connected: boolean;
  scopeMissing?: boolean;
  googleEmail: string | null;
  calendarId: string;
  connectedAt: string | null;
  updatedAt: string | null;
}

const DEFAULT_DISCONNECTED_STATUS: GoogleCalendarStatus = {
  configured: true,
  connected: false,
  googleEmail: null,
  calendarId: "primary",
  connectedAt: null,
  updatedAt: null,
};

function revalidateCalendarViews() {
  revalidatePath("/mentor/calendar");
  revalidatePath("/beneficiary/sessions");
  revalidatePath("/expert/sessions");
  revalidatePath("/expert/masterclasses");
  revalidatePath("/dashboard/mentor");
  revalidatePath("/dashboard/beneficiaire");
  revalidatePath("/dashboard/expert");
}

/**
 * Calcule l'URI de redirection OAuth correspondant exactement aux URIs déclarées
 * dans Google Cloud Console (`http://localhost:3000/api/calendar/callback` en local
 * et `https://acceent-mentoring.vercel.app/calendar/callback` en production).
 */
async function resolveGoogleCallbackRedirectUri(): Promise<string> {
  const explicit =
    process.env.GOOGLE_CALENDAR_REDIRECT_URI?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_REDIRECT_URI?.trim();
  if (explicit) {
    return explicit;
  }

  try {
    const reqHeaders = await headers();
    const rawHost =
      reqHeaders.get("x-forwarded-host") ?? reqHeaders.get("host") ?? "";
    const host = rawHost.split(",")[0]?.trim() ?? "";
    const rawProto = (reqHeaders.get("x-forwarded-proto") ?? "")
      .split(",")[0]
      ?.trim()
      .toLowerCase();
    const isSafeHost = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(host);
    const proto =
      rawProto === "https" || rawProto === "http"
        ? rawProto
        : host.startsWith("localhost") || host.startsWith("127.0.0.1")
        ? "http"
        : "https";

    if (host && isSafeHost) {
      const origin = `${proto}://${host}`.replace(/\/+$/, "");
      if (origin.includes("localhost:3000") || origin.includes("127.0.0.1:3000")) {
        return `${origin}/api/calendar/callback`;
      }
      return `${origin}/calendar/callback`;
    }
  } catch {
    // Fallback sur les variables d'environnement hors contexte de requête
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.NODE_ENV === "development"
      ? "http://localhost:3000"
      : "https://acceent-mentoring.vercel.app")
  ).replace(/\/+$/, "");

  if (siteUrl.includes("localhost:3000")) {
    return `${siteUrl}/api/calendar/callback`;
  }
  return `${siteUrl}/calendar/callback`;
}

export async function getGoogleCalendarStatusAction(): Promise<GoogleCalendarStatus> {
  const res = await apiRequest<GoogleCalendarStatus>("/google-calendar/status");
  if (!res.ok || !res.data) {
    return DEFAULT_DISCONNECTED_STATUS;
  }
  return res.data;
}

export async function getGoogleCalendarAuthUrlAction(
  returnTo: string
): Promise<{ ok: boolean; authUrl?: string; error?: string }> {
  const redirectUri = await resolveGoogleCallbackRedirectUri();
  const res = await apiRequest<{ authUrl: string; redirectUri: string }>(
    "/google-calendar/auth-url",
    {
      query: {
        returnTo,
        redirectUri,
      },
    }
  );

  if (!res.ok || !res.data?.authUrl) {
    return {
      ok: false,
      error:
        res.error ??
        "Impossible d'initialiser la connexion Google Agenda pour le moment.",
    };
  }

  return { ok: true, authUrl: res.data.authUrl };
}

export async function syncUpcomingGoogleCalendarAction(): Promise<{
  ok: boolean;
  syncedCount?: number;
  totalCandidates?: number;
  error?: string;
}> {
  const res = await apiRequest<{
    syncedCount: number;
    totalCandidates: number;
  }>("/google-calendar/sync", {
    method: "POST",
  });

  if (!res.ok || !res.data) {
    return {
      ok: false,
      error:
        res.error ?? "Impossible de synchroniser vos sessions vers Google Agenda.",
    };
  }

  revalidateCalendarViews();
  return {
    ok: true,
    syncedCount: res.data.syncedCount,
    totalCandidates: res.data.totalCandidates,
  };
}

export async function syncSingleSessionCalendarAction(
  sessionId: string
): Promise<{
  ok: boolean;
  data?: MentorshipSessionApiItem;
  error?: string;
}> {
  const res = await apiRequest<MentorshipSessionApiItem>(
    `/sessions/${encodeURIComponent(sessionId)}/sync-calendar`,
    {
      method: "POST",
    }
  );

  if (!res.ok || !res.data) {
    return {
      ok: false,
      error:
        res.error ??
        "Impossible de synchroniser cette session avec Google Agenda.",
    };
  }

  revalidateCalendarViews();
  return { ok: true, data: res.data };
}

export async function disconnectGoogleCalendarAction(): Promise<{
  ok: boolean;
  message?: string;
  error?: string;
}> {
  const res = await apiRequest<{ connected: boolean; message?: string }>(
    "/google-calendar/disconnect",
    {
      method: "DELETE",
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      error: res.error ?? "Impossible de déconnecter Google Agenda.",
    };
  }

  revalidateCalendarViews();
  return {
    ok: true,
    message: res.data?.message ?? "Google Agenda déconnecté.",
  };
}
