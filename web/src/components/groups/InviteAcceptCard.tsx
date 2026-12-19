"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Loader2, Users, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { getBadgeTextColor } from "@/lib/utils";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { GroupInvitation, Locale } from "@/types";
import type { Dictionary } from "@/i18n";

export function InviteAcceptCard({
  invitation,
  isExpired,
  isAuthenticated,
  locale,
  dict,
}: {
  invitation: GroupInvitation | null;
  isExpired: boolean;
  isAuthenticated: boolean;
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topBar = (
    <div className="fixed right-4 top-4 flex items-center gap-2 sm:right-6 sm:top-6">
      <LanguageSwitcher locale={locale} compact />
      <ThemeToggle />
    </div>
  );

  if (!invitation) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        {topBar}
        <div className="card w-full max-w-md space-y-4 p-8 text-center">
          <div className="flex justify-center">
            <BrandLogo locale={locale} href={`/${locale}`} />
          </div>
          <p className="text-sm text-foreground-muted">
            {dict.invitePage.notFound}
          </p>
          <Link href={`/${locale}`} className="btn btn-secondary">
            {dict.auth.backHome}
          </Link>
        </div>
      </div>
    );
  }

  const inactive = invitation.status !== "pending" || isExpired;
  const groupColor = invitation.group?.color || "#CA8A04";

  async function accept() {
    if (!invitation) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ group: { slug: string } }>(
        `/invitations/${invitation.token}/accept`,
        { method: "POST" }
      );
      router.push(`/${locale}/app/groups/${res.group.slug}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : dict.common.errorGeneric);
      setLoading(false);
    }
  }

  async function decline() {
    if (!invitation) return;
    setLoading(true);
    try {
      await apiFetch(`/invitations/${invitation.token}/decline`, {
        method: "POST",
      });
      router.push(`/${locale}/app`);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : dict.common.errorGeneric);
      setLoading(false);
    }
  }

  const returnPath = `/${locale}/invite/${invitation.token}`;

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-6">
      {topBar}

      <div className="card w-full max-w-md space-y-6 p-7 sm:p-8">
        <div className="flex justify-center">
          <BrandLogo locale={locale} href={`/${locale}`} />
        </div>

        <div className="space-y-2 text-center">
          <div
            className="mx-auto flex size-14 items-center justify-center rounded-2xl font-mono text-base font-semibold shadow-xs"
            style={{
              backgroundColor: groupColor,
              color: getBadgeTextColor(groupColor),
            }}
          >
            {invitation.group?.key || "ORG"}
          </div>
          <h1 className="pt-2 text-lg font-semibold text-foreground sm:text-xl">
            {dict.invitePage.title}
          </h1>
          <p className="text-base font-semibold text-foreground">
            {invitation.group?.name}
          </p>
          <p className="text-xs text-foreground-muted">
            {dict.invitePage.invitedBy}:{" "}
            <span className="font-medium text-foreground">
              {invitation.inviter?.name}
            </span>{" "}
            · {dict.invitePage.roleLabel}:{" "}
            <span className="font-medium text-foreground">
              {dict.roles[invitation.role]}
            </span>
          </p>
          {typeof invitation.group?.members_count === "number" && (
            <p className="tabular inline-flex items-center gap-1.5 text-xs text-foreground-muted">
              <Users className="size-3.5" />
              {invitation.group.members_count} {dict.invitePage.membersLabel}
            </p>
          )}
        </div>

        {error && (
          <div role="alert" className="alert-error">
            {error}
          </div>
        )}

        {inactive ? (
          <div className="rounded-lg border bg-surface-subtle p-4 text-center text-xs text-foreground-muted">
            {dict.invitePage.expired}
          </div>
        ) : isAuthenticated ? (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={decline}
              disabled={loading}
              className="btn btn-secondary btn-lg flex-1"
            >
              <X className="size-4" />
              {dict.invitePage.declineBtn}
            </button>
            <button
              type="button"
              onClick={accept}
              disabled={loading}
              className="btn btn-primary btn-lg flex-1"
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Check className="size-4" />
              )}
              {dict.invitePage.acceptBtn}
            </button>
          </div>
        ) : (
          <div className="space-y-3 text-center">
            <p className="text-xs text-foreground-muted">
              {dict.invitePage.loginPrompt}
            </p>
            <div className="flex gap-3">
              <Link
                href={`/${locale}/login?next=${encodeURIComponent(returnPath)}`}
                className="btn btn-secondary btn-lg flex-1"
              >
                {dict.nav.login}
              </Link>
              <Link
                href={`/${locale}/register?next=${encodeURIComponent(
                  returnPath
                )}`}
                className="btn btn-primary btn-lg flex-1"
              >
                {dict.nav.getStarted}
              </Link>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t pt-4 text-[11px] text-foreground-subtle">
          <Link href={`/${locale}/legal/privacy`} className="hover:text-foreground">
            {dict.footer.privacy}
          </Link>
          <span aria-hidden="true">·</span>
          <Link href={`/${locale}/legal/terms`} className="hover:text-foreground">
            {dict.footer.terms}
          </Link>
        </div>
      </div>
    </div>
  );
}
