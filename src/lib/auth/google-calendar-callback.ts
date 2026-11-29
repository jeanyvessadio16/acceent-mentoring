import { type NextRequest, NextResponse } from "next/server";
import { apiRequest } from "@/lib/api/server-client";

function sanitizeInternalPath(rawPath?: string | null): string {
  const trimmed = (rawPath ?? "").trim();
  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/dashboard";
  }
  return trimmed;
}

export async function handleGoogleCalendarCallback(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const oauthError = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (oauthError) {
    const dest = new URL("/dashboard", request.url);
    dest.searchParams.set("calendar", "cancelled");
    return NextResponse.redirect(dest);
  }

  if (!code || !state) {
    const dest = new URL("/dashboard", request.url);
    dest.searchParams.set("calendar", "error");
    return NextResponse.redirect(dest);
  }

  const res = await apiRequest<{
    connected: boolean;
    googleEmail?: string | null;
    returnTo?: string;
    syncedSessionsCount?: number;
  }>("/google-calendar/callback", {
    method: "POST",
    body: { code, state },
  });

  if (!res.ok || !res.data?.connected) {
    if (res.status === 401) {
      const loginDest = new URL("/login", request.url);
      return NextResponse.redirect(loginDest);
    }
    const errDest = new URL("/dashboard", request.url);
    errDest.searchParams.set("calendar", "error");
    return NextResponse.redirect(errDest);
  }

  const targetPath = sanitizeInternalPath(res.data.returnTo);
  const successDest = new URL(targetPath, request.url);
  successDest.searchParams.set("calendar", "connected");
  if (
    typeof res.data.syncedSessionsCount === "number" &&
    res.data.syncedSessionsCount > 0
  ) {
    successDest.searchParams.set(
      "synced",
      String(res.data.syncedSessionsCount)
    );
  }

  return NextResponse.redirect(successDest);
}
