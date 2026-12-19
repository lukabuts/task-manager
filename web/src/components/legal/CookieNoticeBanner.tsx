"use client";

import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { useStorageConsent } from "@/components/providers/StorageConsentProvider";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/types";

export function CookieNoticeBanner({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const { hydrated, decided, acceptAll, essentialOnly, openModal } =
    useStorageConsent();

  if (!hydrated || decided) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label={dict.cookies.bannerTitle}
      className="fixed inset-x-3 bottom-16 z-40 mx-auto max-w-2xl rounded-2xl border bg-surface/95 p-4 shadow-modal backdrop-blur-md sm:inset-x-6 sm:bottom-5 lg:bottom-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold text-foreground">
            {dict.cookies.bannerTitle}
          </p>
          <p className="text-xs leading-relaxed text-foreground-muted">
            {dict.cookies.bannerBody}{" "}
            <Link
              href={`/${locale}/legal/cookies`}
              className="underline decoration-border-strong underline-offset-2 hover:text-foreground"
            >
              {dict.cookies.policyLink}
            </Link>
            .
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-nowrap">
          <button
            type="button"
            onClick={essentialOnly}
            className="btn btn-secondary btn-sm flex-1 sm:flex-none"
          >
            {dict.cookies.essentialOnly}
          </button>
          <button
            type="button"
            onClick={acceptAll}
            className="btn btn-dark btn-sm flex-1 sm:flex-none"
          >
            {dict.cookies.acceptPreferences}
          </button>
          <button
            type="button"
            onClick={openModal}
            aria-label={dict.cookies.customize}
            title={dict.cookies.customize}
            className="btn btn-ghost btn-icon btn-sm border"
          >
            <SlidersHorizontal className="size-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
