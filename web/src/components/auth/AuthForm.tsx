"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { getBadgeTextColor } from "@/lib/utils";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PriorityIcon, StatusIcon } from "@/components/ui/TaskGlyphs";
import { cn } from "@/lib/utils";
import type { Locale, OAuthProvidersMap } from "@/types";
import type { Dictionary } from "@/i18n";

export function AuthForm({
  mode,
  locale,
  dict,
  oauthProviders,
}: {
  mode: "login" | "register";
  locale: Locale;
  dict: Dictionary;
  oauthProviders?: OAuthProvidersMap;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");
  const oauthErrorCode = searchParams.get("oauth_error");
  const uid = useId();

  const initialOAuthError = oauthErrorCode
    ? dict.auth.oauthErrors[
        oauthErrorCode as keyof typeof dict.auth.oauthErrors
      ] || dict.auth.oauthErrors.auth_failed
    : null;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acknowledgePrivacy, setAcknowledgePrivacy] = useState(false);
  const [consentHighlight, setConsentHighlight] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialOAuthError);

  const consentAccepted = acceptTerms && acknowledgePrivacy;

  function handleConsentBlocked() {
    setConsentHighlight(true);
    setError(dict.auth.consentRequired);
    document
      .getElementById(`${uid}-legal-box`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "register" && password !== passwordConfirmation) {
      setError(dict.auth.passwordMismatch);
      return;
    }

    if (mode === "register" && !consentAccepted) {
      setConsentHighlight(true);
      setError(dict.auth.consentRequired);
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        await apiFetch("/api/auth/login", {
          method: "POST",
          body: { email, password },
        });
      } else {
        await apiFetch("/api/auth/register", {
          method: "POST",
          body: {
            name,
            email,
            password,
            password_confirmation: passwordConfirmation,
            locale,
            accept_terms: true,
            acknowledge_privacy: true,
          },
        });
      }

      const target =
        nextUrl && nextUrl.startsWith("/") ? nextUrl : `/${locale}/app`;
      router.push(target);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(dict.common.errorGeneric);
      }
      setLoading(false);
    }
  }

  const previewTasks = [
    {
      code: "ENG-12",
      title:
        locale === "ka"
          ? "კანბან დაფის დამატება"
          : "Ship Kanban column filtering",
      status: "in_progress" as const,
      priority: "urgent" as const,
    },
    {
      code: "ENG-14",
      title:
        locale === "ka"
          ? "ჯგუფის მოწვევები და როლები"
          : "Role permissions for team invites",
      status: "in_review" as const,
      priority: "high" as const,
    },
    {
      code: "DES-08",
      title:
        locale === "ka"
          ? "ქართული და ინგლისური თემები"
          : "Georgian & English typography audit",
      status: "done" as const,
      priority: "medium" as const,
    },
  ];

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* Left Context Panel */}
      <div className="hidden flex-col justify-between border-r bg-surface-subtle p-10 xl:p-12 lg:flex">
        <BrandLogo locale={locale} href={`/${locale}`} />

        <div className="max-w-md space-y-8">
          <div className="space-y-3">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              {dict.auth.sideHeadline}
            </h2>
            <p className="text-sm leading-relaxed text-foreground-muted">
              {dict.auth.sideSubtitle}
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border bg-surface shadow-card">
            <div className="flex items-center justify-between border-b bg-surface-subtle/60 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex h-5 items-center rounded px-1.5 font-mono text-[10px] font-semibold"
                  style={{
                    backgroundColor: "#CA8A04",
                    color: getBadgeTextColor("#CA8A04"),
                  }}
                >
                  ENG
                </span>
                <span className="text-xs font-medium text-foreground">
                  {dict.auth.previewHeader}
                </span>
              </div>
              <span className="tabular text-[11px] text-foreground-subtle">
                3 {dict.groups.tasksCount}
              </span>
            </div>
            <div className="divide-y">
              {previewTasks.map((t) => (
                <div
                  key={t.code}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <StatusIcon status={t.status} className="size-3.5" />
                    <span className="shrink-0 font-mono text-[11px] text-foreground-subtle">
                      {t.code}
                    </span>
                    <span className="truncate font-medium text-foreground">
                      {t.title}
                    </span>
                  </div>
                  <PriorityIcon priority={t.priority} className="size-3.5" />
                </div>
              ))}
            </div>
          </div>

          <ul className="space-y-2.5 text-sm text-foreground-muted">
            {dict.auth.sideBullets.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-foreground-subtle">
          © {new Date().getFullYear()} {dict.brand.name}
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-between bg-surface p-6 sm:p-10">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/${locale}`}
            className="btn btn-ghost btn-sm -ml-2"
          >
            <ArrowLeft className="size-3.5" />
            {dict.auth.backHome}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher locale={locale} compact />
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-sm py-10">
          <div className="mb-6 lg:hidden">
            <BrandLogo locale={locale} href={`/${locale}`} />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {mode === "login"
              ? dict.auth.welcomeBack
              : dict.auth.createAccount}
          </h1>
          <p className="mt-1.5 text-sm text-foreground-muted">
            {mode === "login"
              ? dict.auth.loginSubtitle
              : dict.auth.registerSubtitle}
          </p>

          {error && (
            <div role="alert" className="alert-error mt-5">
              {error}
            </div>
          )}

          <OAuthButtons
            providers={oauthProviders}
            locale={locale}
            nextUrl={nextUrl}
            dict={dict}
            requireConsent={mode === "register"}
            consentAccepted={consentAccepted}
            onConsentBlocked={handleConsentBlocked}
          />
          {mode === "register" &&
            (oauthProviders?.google || oauthProviders?.github) &&
            !consentAccepted && (
              <p className="mt-2 text-center text-[11px] text-foreground-subtle">
                {dict.auth.oauthConsentHint}
              </p>
            )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <div>
                <label htmlFor={`${uid}-name`} className="label">
                  {dict.auth.name}
                </label>
                <input
                  id={`${uid}-name`}
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={dict.auth.namePlaceholder}
                  className="input"
                />
              </div>
            )}

            <div>
              <label htmlFor={`${uid}-email`} className="label">
                {dict.auth.email}
              </label>
              <input
                id={`${uid}-email`}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={dict.auth.emailPlaceholder}
                className="input"
              />
            </div>

            <div>
              <label htmlFor={`${uid}-password`} className="label">
                {dict.auth.password}
              </label>
              <div className="relative">
                <input
                  id={`${uid}-password`}
                  type={showPw ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={dict.auth.passwordPlaceholder}
                  className="input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={
                    showPw ? dict.auth.hidePassword : dict.auth.showPassword
                  }
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-foreground-subtle hover:text-foreground"
                >
                  {showPw ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label htmlFor={`${uid}-confirm`} className="label">
                  {dict.auth.confirmPassword}
                </label>
                <div className="relative">
                  <input
                    id={`${uid}-confirm`}
                    type={showConfirmPw ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={passwordConfirmation}
                    onChange={(e) => setPasswordConfirmation(e.target.value)}
                    placeholder={dict.auth.confirmPasswordPlaceholder}
                    className="input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    aria-label={
                      showConfirmPw
                        ? dict.auth.hidePassword
                        : dict.auth.showPassword
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-foreground-subtle hover:text-foreground"
                  >
                    {showConfirmPw ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {mode === "register" && (
              <div
                id={`${uid}-legal-box`}
                className={cn(
                  "space-y-3 rounded-xl border bg-surface-subtle/60 p-3.5 transition-colors",
                  consentHighlight && !consentAccepted
                    ? "border-rose-400 bg-rose-50/40 dark:border-rose-700 dark:bg-rose-950/20"
                    : "border-border"
                )}
              >
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-foreground-muted">
                  <input
                    id={`${uid}-accept-terms`}
                    type="checkbox"
                    required
                    checked={acceptTerms}
                    onChange={(e) => {
                      setAcceptTerms(e.target.checked);
                      if (e.target.checked && acknowledgePrivacy) {
                        setConsentHighlight(false);
                        setError(null);
                      }
                    }}
                    className="mt-0.5 size-4 shrink-0 cursor-pointer rounded accent-brand-500"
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
                    id={`${uid}-ack-privacy`}
                    type="checkbox"
                    required
                    checked={acknowledgePrivacy}
                    onChange={(e) => {
                      setAcknowledgePrivacy(e.target.checked);
                      if (acceptTerms && e.target.checked) {
                        setConsentHighlight(false);
                        setError(null);
                      }
                    }}
                    className="mt-0.5 size-4 shrink-0 cursor-pointer rounded accent-brand-500"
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
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-lg w-full"
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              {mode === "login"
                ? loading
                  ? dict.auth.signingIn
                  : dict.auth.signInBtn
                : loading
                ? dict.auth.registering
                : dict.auth.registerBtn}
            </button>

            {mode === "login" && (
              <p className="text-center text-[11px] leading-relaxed text-foreground-subtle">
                {dict.auth.loginLegalNotePrefix}{" "}
                <Link href={`/${locale}/legal/privacy`} className="underline hover:text-foreground">
                  {dict.footer.privacy}
                </Link>{" "}
                {dict.auth.loginLegalNoteAnd}{" "}
                <Link href={`/${locale}/legal/terms`} className="underline hover:text-foreground">
                  {dict.footer.terms}
                </Link>
                .
              </p>
            )}
          </form>

          <p className="mt-6 text-center text-xs text-foreground-muted">
            {mode === "login" ? dict.auth.noAccount : dict.auth.haveAccount}{" "}
            <Link
              href={
                mode === "login"
                  ? `/${locale}/register${
                      nextUrl ? `?next=${encodeURIComponent(nextUrl)}` : ""
                    }`
                  : `/${locale}/login${
                      nextUrl ? `?next=${encodeURIComponent(nextUrl)}` : ""
                    }`
              }
              className="link"
            >
              {mode === "login" ? dict.auth.goRegister : dict.auth.goLogin}
            </Link>
          </p>
        </div>

        <nav
          aria-label={dict.legal.legalNavLabel}
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-foreground-subtle"
        >
          <Link href={`/${locale}/legal`} className="hover:text-foreground">
            {dict.footer.legalCenter}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href={`/${locale}/legal/privacy`} className="hover:text-foreground">
            {dict.footer.privacy}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href={`/${locale}/legal/terms`} className="hover:text-foreground">
            {dict.footer.terms}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href={`/${locale}/legal/cookies`} className="hover:text-foreground">
            {dict.footer.cookies}
          </Link>
        </nav>
      </div>
    </div>
  );
}
