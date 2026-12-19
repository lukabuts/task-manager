import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_COOKIE,
  TOKEN_COOKIE,
} from "@/i18n/config";
import {
  getPublicOrigin,
  isValidOAuthProvider,
  OAUTH_STATE_COOKIE,
  sanitizeNextPath,
  type OAuthStatePayload,
} from "@/lib/oauth";
import { getClientForwardHeaders, LARAVEL_API_URL } from "@/lib/server-api";
import type { Locale } from "@/types";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function clearStateCookie(response: NextResponse) {
  response.cookies.set(OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/api/auth/oauth",
    maxAge: 0,
  });
  return response;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const origin = getPublicOrigin(request);

  const rawStateCookie = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  let stored: OAuthStatePayload | null = null;
  if (rawStateCookie) {
    try {
      stored = JSON.parse(rawStateCookie) as OAuthStatePayload;
    } catch {
      stored = null;
    }
  }

  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const fallbackLocale: Locale =
    stored?.locale && isValidLocale(stored.locale)
      ? stored.locale
      : cookieLocale && isValidLocale(cookieLocale)
      ? cookieLocale
      : DEFAULT_LOCALE;
  const mode: "login" | "link" | "admin" =
    stored?.mode === "link"
      ? "link"
      : stored?.mode === "admin"
      ? "admin"
      : "login";
  const next = sanitizeNextPath(stored?.next ?? null);

  function errorRedirect(code: string) {
    const params = new URLSearchParams();
    if (mode === "link") {
      params.set("tab", "security");
      params.set("oauth_error", code);
      return clearStateCookie(
        NextResponse.redirect(
          new URL(`/${fallbackLocale}/app/settings?${params.toString()}`, origin)
        )
      );
    }

    if (mode === "admin") {
      params.set("oauth_error", code);
      return clearStateCookie(
        NextResponse.redirect(
          new URL(`/admin?${params.toString()}`, origin)
        )
      );
    }

    params.set("oauth_error", code);
    if (next) params.set("next", next);
    return clearStateCookie(
      NextResponse.redirect(
        new URL(`/${fallbackLocale}/login?${params.toString()}`, origin)
      )
    );
  }

  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) {
    return errorRedirect(
      providerError === "access_denied" ? "cancelled" : "auth_failed"
    );
  }

  if (!isValidOAuthProvider(provider)) {
    return errorRedirect("provider_unavailable");
  }

  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");

  if (
    !stored ||
    stored.provider !== provider ||
    !code ||
    !returnedState ||
    !stored.state ||
    !safeCompare(returnedState, stored.state)
  ) {
    return errorRedirect("invalid_state");
  }

  const isProd = process.env.NODE_ENV === "production";

  if (mode === "link") {
    const token = request.cookies.get(TOKEN_COOKIE)?.value;
    if (!token) {
      return clearStateCookie(
        NextResponse.redirect(new URL(`/${fallbackLocale}/login`, origin))
      );
    }

    try {
      const res = await fetch(
        `${LARAVEL_API_URL}/api/v1/auth/oauth/${provider}/link`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...getClientForwardHeaders(request.headers),
          },
          body: JSON.stringify({
            code,
            code_verifier: stored.codeVerifier,
          }),
          cache: "no-store",
        }
      );

      const data = await res.json();
      if (!res.ok) {
        return errorRedirect(
          typeof data?.code === "string" ? data.code : "link_failed"
        );
      }

      const params = new URLSearchParams({
        tab: "security",
        oauth_linked: provider,
      });
      return clearStateCookie(
        NextResponse.redirect(
          new URL(`/${fallbackLocale}/app/settings?${params.toString()}`, origin)
        )
      );
    } catch {
      return errorRedirect("link_failed");
    }
  }

  // Standard Sign In / Sign Up flow
  try {
    const res = await fetch(
      `${LARAVEL_API_URL}/api/v1/auth/oauth/${provider}/callback`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...getClientForwardHeaders(request.headers),
        },
        body: JSON.stringify({
          code,
          code_verifier: stored.codeVerifier,
          locale: fallbackLocale,
          intent: mode === "admin" ? "admin" : "login",
          legal_accepted: stored.legalAccepted === true,
        }),
        cache: "no-store",
      }
    );

    const data = await res.json();
    if (!res.ok || !data?.token) {
      return errorRedirect(
        typeof data?.code === "string" ? data.code : "auth_failed"
      );
    }

    const userLocale: Locale =
      data.user?.locale && isValidLocale(data.user.locale)
        ? data.user.locale
        : fallbackLocale;

    const isAdminUser = data.is_admin === true || data.user?.is_admin === true;
    const destination = isAdminUser
      ? next && next.startsWith("/admin")
        ? next
        : "/admin"
      : next || `/${userLocale}/app`;
    const response = NextResponse.redirect(new URL(destination, origin));

    response.cookies.set(TOKEN_COOKIE, data.token, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    if (data.user?.locale && isValidLocale(data.user.locale)) {
      response.cookies.set(LOCALE_COOKIE, data.user.locale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }

    return clearStateCookie(response);
  } catch {
    return errorRedirect("auth_failed");
  }
}
