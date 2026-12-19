"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2, Lock, LogOut, ShieldCheck } from "lucide-react";
import { GitHubIcon, GoogleIcon } from "@/components/auth/OAuthButtons";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { apiFetch } from "@/lib/client-api";

const ERROR_TEXT: Record<string, string> = {
  admin_unauthorized:
    "Access denied. That account is not authorized to access the administrator console.",
  email_unverified:
    "Access denied. Your OAuth provider did not return a verified primary email address.",
  provider_disabled:
    "GitHub admin sign-in is currently turned off in Security settings. Use Google instead.",
  subject_mismatch:
    "Access denied. Account ID does not match the pinned administrator identity.",
  invalid_state:
    "OAuth security state check failed or expired. Please try signing in again.",
  cancelled: "OAuth sign-in was cancelled before completing.",
  auth_failed: "Authentication failed with the OAuth provider. Please retry.",
  provider_unavailable: "This OAuth provider is currently unavailable.",
  admin_oauth_required:
    "Your current session was not created through Google or GitHub OAuth. Please sign in with OAuth below.",
};

export function AdminLoginGate({
  oauthError,
  googleConfigured,
  githubConfigured,
  allowGithubAdmin,
  currentUserEmail,
  currentUserIsAdmin,
}: {
  oauthError: string | null;
  googleConfigured: boolean;
  githubConfigured: boolean;
  allowGithubAdmin: boolean;
  currentUserEmail?: string | null;
  currentUserIsAdmin?: boolean;
}) {
  const [pending, setPending] = useState<"google" | "github" | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const errorMessage = oauthError
    ? ERROR_TEXT[oauthError] || `Authentication rejected (${oauthError}).`
    : currentUserEmail
    ? currentUserIsAdmin
      ? "Your current session needs a fresh Google or GitHub OAuth sign-in to unlock /admin."
      : `Signed in as ${currentUserEmail}, which is not an administrator account.`
    : null;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/admin";
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex h-14 items-center justify-between px-4 sm:px-6">
        <Link href="/en" className="btn btn-ghost btn-sm">
          <ArrowLeft className="size-3.5" />
          Back to Organizer
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md space-y-5">
          <div className="flex flex-col items-center text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-foreground text-surface shadow-card">
              <ShieldCheck className="size-6" />
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-foreground">
              Organizer Admin Console
            </h1>
            <p className="mt-1.5 text-sm text-foreground-muted">
              Single-administrator control plane at{" "}
              <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-xs text-foreground">
                /admin
              </code>
            </p>
          </div>

          <div className="card p-6 shadow-lift">
            <div className="mb-5 flex items-center justify-center gap-2 rounded-full border bg-surface-subtle px-3 py-1.5 text-xs font-medium text-foreground-muted">
              <Lock className="size-3.5 text-foreground" />
              Passwordless OAuth Only · Authorized Administrator
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="alert-error mb-5 flex items-start gap-2.5 text-xs leading-relaxed"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <div>{errorMessage}</div>
              </div>
            )}

            {/* NO username field, NO password field, NO register link */}
            <div className="space-y-2.5">
              {googleConfigured && (
                <a
                  href="/api/auth/oauth/google?mode=admin&next=/admin"
                  onClick={() => setPending("google")}
                  aria-disabled={pending !== null}
                  className="btn btn-secondary btn-lg w-full justify-center gap-2.5"
                >
                  {pending === "google" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <GoogleIcon className="size-4 shrink-0" />
                  )}
                  <span>
                    {pending === "google"
                      ? "Redirecting to Google..."
                      : "Continue with Google"}
                  </span>
                </a>
              )}

              {githubConfigured && allowGithubAdmin && (
                <a
                  href="/api/auth/oauth/github?mode=admin&next=/admin"
                  onClick={() => setPending("github")}
                  aria-disabled={pending !== null}
                  className="btn btn-dark btn-lg w-full justify-center gap-2.5"
                >
                  {pending === "github" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <GitHubIcon className="size-4 shrink-0" />
                  )}
                  <span>
                    {pending === "github"
                      ? "Redirecting to GitHub..."
                      : "Continue with GitHub"}
                  </span>
                </a>
              )}
            </div>

            {currentUserEmail && (
              <div className="mt-4 flex items-center justify-between border-t pt-4">
                <Link href="/en/app" className="text-xs font-medium text-foreground-muted hover:text-foreground">
                  Go to workspace →
                </Link>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleSignOut}
                  className="btn btn-ghost btn-sm text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="size-3.5" />
                  {signingOut ? "Signing out..." : "Sign out"}
                </button>
              </div>
            )}

            <p className="mt-5 text-center text-[11px] text-foreground-subtle">
              Protected by verified primary email allowlist &amp; OAuth-scoped Sanctum tokens. Password login is permanently disabled for <code className="font-mono">/admin</code>.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
