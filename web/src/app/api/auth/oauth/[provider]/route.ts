import { createHash, randomBytes } from "crypto";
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const origin = getPublicOrigin(request);

  const queryLocale = request.nextUrl.searchParams.get("locale");
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale: Locale =
    queryLocale && isValidLocale(queryLocale)
      ? queryLocale
      : cookieLocale && isValidLocale(cookieLocale)
      ? cookieLocale
      : DEFAULT_LOCALE;

  if (!isValidOAuthProvider(provider)) {
    return NextResponse.redirect(
      new URL(`/${locale}/login?oauth_error=provider_unavailable`, origin)
    );
  }

  const rawMode = request.nextUrl.searchParams.get("mode");
  const mode: "login" | "link" | "admin" =
    rawMode === "link" ? "link" : rawMode === "admin" ? "admin" : "login";
  const next = sanitizeNextPath(request.nextUrl.searchParams.get("next"));
  const legalAccepted =
    request.nextUrl.searchParams.get("legal_accepted") === "1";

  if (mode === "link" && !request.cookies.get(TOKEN_COOKIE)?.value) {
    return NextResponse.redirect(new URL(`/${locale}/login`, origin));
  }

  const errorBase =
    mode === "link"
      ? `/${locale}/app/settings?tab=security`
      : mode === "admin"
      ? "/admin"
      : `/${locale}/login`;
  const errorSep = errorBase.includes("?") ? "&" : "?";

  const state = randomBytes(24).toString("base64url");
  let codeVerifier: string | null = null;
  let codeChallenge: string | null = null;

  if (provider === "google") {
    codeVerifier = randomBytes(32).toString("base64url");
    codeChallenge = createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");
  }

  try {
    const urlEndpoint = new URL(
      `${LARAVEL_API_URL}/api/v1/auth/oauth/${provider}/url`
    );
    urlEndpoint.searchParams.set("state", state);
    if (codeChallenge) {
      urlEndpoint.searchParams.set("code_challenge", codeChallenge);
    }

    const res = await fetch(urlEndpoint.toString(), {
      headers: {
        Accept: "application/json",
        ...getClientForwardHeaders(request.headers),
      },
      cache: "no-store",
    });

    const data = await res.json();
    if (!res.ok || !data?.url) {
      return NextResponse.redirect(
        new URL(`${errorBase}${errorSep}oauth_error=provider_unavailable`, origin)
      );
    }

    const payload: OAuthStatePayload = {
      state,
      provider,
      mode,
      locale,
      next,
      codeVerifier,
      legalAccepted,
    };

    const response = NextResponse.redirect(data.url);
    const isProd = process.env.NODE_ENV === "production";
    response.cookies.set(OAUTH_STATE_COOKIE, JSON.stringify(payload), {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/api/auth/oauth",
      maxAge: 600,
    });

    return response;
  } catch {
    return NextResponse.redirect(
      new URL(`${errorBase}${errorSep}oauth_error=provider_unavailable`, origin)
    );
  }
}
