import type { NextRequest } from "next/server";
import type { Locale, OAuthProvider } from "@/types";

export const OAUTH_STATE_COOKIE = "organizer_oauth_state";
export const VALID_OAUTH_PROVIDERS = ["google", "github"] as const;

export interface OAuthStatePayload {
  state: string;
  provider: OAuthProvider;
  mode: "login" | "link" | "admin";
  locale: Locale;
  next: string | null;
  codeVerifier: string | null;
  legalAccepted?: boolean;
}

export function isValidOAuthProvider(value: string): value is OAuthProvider {
  return value === "google" || value === "github";
}

export function sanitizeNextPath(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }
  return value;
}

export function getPublicOrigin(request: NextRequest): string {
  const forwardedHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";

  if (
    forwardedHost &&
    !forwardedHost.startsWith("127.0.0.1") &&
    !forwardedHost.startsWith("localhost")
  ) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return process.env.NEXT_PUBLIC_APP_URL || "https://task-manager.lukabuts.site";
}
