"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { Dictionary } from "@/i18n";
import type { Locale, User } from "@/types";

export function LegalConsentGate({
  user,
  locale,
  dict,
}: {
  user: User;
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acknowledgePrivacy, setAcknowledgePrivacy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const legal = user.legal;
  const bothChecked = acceptTerms && acknowledgePrivacy;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!bothChecked) {
      setError(dict.auth.consentRequired);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await apiFetch("/legal/accept", {
        method: "POST",
        body: {
          accept_terms: true,
          acknowledge_privacy: true,
          source: "reconsent",
          locale,
        },
      });
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : dict.common.errorGeneric
      );
      setSaving(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push(`/${locale}`);
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background p-4 sm:p-6">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between py-2">
        <BrandLogo locale={locale} href={`/${locale}`} size="sm" />
        <div className="flex items-center gap-2">
          <LanguageSwitcher locale={locale} compact />
          <ThemeToggle />
        </div>
      </div>

      <main className="mx-auto my-auto w-full max-w-lg py-6">
        <form onSubmit={handleSubmit} className="card space-y-5 p-6 sm:p-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-foreground-muted">
              <ShieldCheck className="size-3.5 text-brand-700 dark:text-brand-400" />
              <span>{dict.legal.gate.badge}</span>
              {legal && (
                <span className="font-mono text-foreground-subtle">
                  · v{legal.current_terms_version}
                </span>
              )}
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {dict.legal.gate.title}
            </h1>
            <p className="text-xs leading-relaxed text-foreground-muted sm:text-sm">
              {dict.legal.gate.subtitle}
            </p>
            {legal && (
              <p className="text-[11px] text-foreground-subtle">
                {dict.legal.effectiveLabel}: {legal.effective_date} ·{" "}
                {user.email}
              </p>
            )}
          </div>

          <ul className="space-y-2 rounded-xl border bg-surface-subtle/60 p-4 text-xs leading-relaxed text-foreground-muted">
            {dict.legal.gate.summaryPoints.map((pt) => (
              <li key={pt} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          {error && (
            <div role="alert" className="alert-error">
              {error}
            </div>
          )}

          <div className="space-y-3 rounded-xl border bg-surface p-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-foreground-muted">
              <input
                type="checkbox"
                required
                checked={acceptTerms}
                onChange={(e) => {
                  setAcceptTerms(e.target.checked);
                  if (e.target.checked && acknowledgePrivacy) setError(null);
                }}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand-500"
              />
              <span>
                {dict.auth.acceptTermsPrefix}{" "}
                <Link
                  href={`/${locale}/legal/terms`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link"
                >
                  {dict.auth.termsLinkLabel}
                </Link>{" "}
                {dict.auth.acceptTermsSuffix}
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-foreground-muted">
              <input
                type="checkbox"
                required
                checked={acknowledgePrivacy}
                onChange={(e) => {
                  setAcknowledgePrivacy(e.target.checked);
                  if (acceptTerms && e.target.checked) setError(null);
                }}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand-500"
              />
              <span>
                {dict.auth.acknowledgePrivacyPrefix}{" "}
                <Link
                  href={`/${locale}/legal/privacy`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link"
                >
                  {dict.auth.privacyLinkLabel}
                </Link>{" "}
                {dict.auth.acknowledgePrivacySuffix}
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut || saving}
              className="btn btn-secondary"
            >
              {signingOut ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogOut className="size-4" />
              )}
              <span>{dict.legal.gate.signOutBtn}</span>
            </button>

            <button
              type="submit"
              disabled={saving || signingOut || !bothChecked}
              className="btn btn-primary"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              <span>
                {saving
                  ? dict.legal.gate.submitting
                  : dict.legal.gate.submitBtn}
              </span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
