import { type NextRequest, NextResponse } from "next/server";
import { apiRequest } from "@/lib/api/server-client";

function sanitizeInternalPath(rawPath?: string | null): string {
  const trimmed = (rawPath ?? "").trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return "/dashboard";
  }
  return trimmed;
}

function extractReturnToFromState(state: string | null): string {
  if (!state) return "/dashboard";
  const parts = state.split(".");
  if (parts.length !== 3) return "/dashboard";
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "="
    );
    const decoded = JSON.parse(
      Buffer.from(padded, "base64").toString("utf-8")
    ) as { returnTo?: unknown };
    if (typeof decoded.returnTo === "string") {
      return sanitizeInternalPath(decoded.returnTo);
    }
  } catch {
    // Repli sur /dashboard si le décodage échoue
  }
  return "/dashboard";
}

export async function handleGoogleCalendarCallback(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const oauthError = searchParams.get("error");
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const fallbackReturnTo = extractReturnToFromState(state);

  if (oauthError) {
    const dest = new URL(fallbackReturnTo, request.url);
    dest.searchParams.set("calendar", "cancelled");
    return NextResponse.redirect(dest);
  }

  if (!code || !state) {
    const dest = new URL(fallbackReturnTo, request.url);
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
    const errDest = new URL(fallbackReturnTo, request.url);
    const isScopeMissing = (res.error ?? "").includes("CALENDAR_SCOPE_MISSING");
    errDest.searchParams.set(
      "calendar",
      isScopeMissing ? "missing_scope" : "error"
    );
    return NextResponse.redirect(errDest);
  }

  const targetPath = sanitizeInternalPath(res.data.returnTo ?? fallbackReturnTo);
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
