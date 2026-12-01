import { NextResponse } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  DEFAULT_ACCESS_TOKEN_MAX_AGE,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_MAX_AGE,
  getApiBaseUrlFromEnv,
} from "@/lib/auth/token-utils";

function resolveTrustedSiteOrigin(requestOrigin: string): string {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configuredSiteUrl) {
    try {
      return new URL(configuredSiteUrl).origin;
    } catch {
      // Repli sur l'origine de la requête si la variable est mal formée
    }
  }
  return requestOrigin;
}

function sanitizeRedirectPath(rawPath: string | null): string {
  if (!rawPath) return "/";
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return "/";
  }
  return trimmed;
}

interface VerifyOtpResponse {
  redirectUrl?: string;
  dashboardUrl?: string;
  session?: {
    accessToken?: string;
    refreshToken?: string;
    expiresIn?: number;
  } | null;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const trustedOrigin = resolveTrustedSiteOrigin(origin);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") || "signup";
  const explicitNext = searchParams.get("next");

  if (tokenHash) {
    try {
      const verifyRes = await fetch(`${getApiBaseUrlFromEnv()}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenHash, type }),
        cache: "no-store",
      });

      if (verifyRes.ok) {
        const data = (await verifyRes.json().catch(() => null)) as VerifyOtpResponse | null;
        const next = sanitizeRedirectPath(
          explicitNext ||
            (type === "recovery" ? "/reset-password" : data?.redirectUrl) ||
            data?.dashboardUrl ||
            "/"
        );
        const redirectTarget = `${trustedOrigin}${next}`;

        const response = NextResponse.redirect(redirectTarget);
        const isProd = process.env.NODE_ENV === "production";

        if (data?.session?.accessToken) {
          response.cookies.set(ACCESS_TOKEN_COOKIE, data.session.accessToken, {
            httpOnly: true,
            sameSite: "lax",
            secure: isProd,
            path: "/",
            maxAge:
              typeof data.session.expiresIn === "number" && data.session.expiresIn > 0
                ? data.session.expiresIn
                : DEFAULT_ACCESS_TOKEN_MAX_AGE,
          });
        }
        if (data?.session?.refreshToken) {
          response.cookies.set(REFRESH_TOKEN_COOKIE, data.session.refreshToken, {
            httpOnly: true,
            sameSite: "lax",
            secure: isProd,
            path: "/",
            maxAge: REFRESH_TOKEN_MAX_AGE,
          });
        }

        return response;
      }
    } catch (err) {
      console.error("Erreur auth callback verify-otp :", err);
    }
  }

  return NextResponse.redirect(`${trustedOrigin}/login?error=auth-callback-error`);
}
