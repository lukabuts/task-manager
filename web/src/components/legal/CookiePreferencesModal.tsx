"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useStorageConsent } from "@/components/providers/StorageConsentProvider";
import { STORAGE_INVENTORY } from "@/lib/legal/config";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/types";

export function CookiePreferencesModal({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const {
    modalOpen,
    closeModal,
    preferencesAllowed,
    gpcEnabled,
    savePreferences,
    acceptAll,
    essentialOnly,
  } = useStorageConsent();

  const [allowPrefs, setAllowPrefs] = useState(preferencesAllowed);

  useEffect(() => {
    if (modalOpen) {
      setAllowPrefs(preferencesAllowed);
    }
  }, [modalOpen, preferencesAllowed]);

  return (
    <Modal
      open={modalOpen}
      onClose={closeModal}
      title={dict.cookies.modalTitle}
      size="lg"
    >
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-foreground-muted">
          {dict.cookies.modalSubtitle}
        </p>

        <div className="flex items-center gap-2 rounded-lg border bg-surface-subtle/70 px-3 py-2 text-xs text-foreground-muted">
          <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            {gpcEnabled ? dict.cookies.gpcActive : dict.cookies.gpcInactive}
          </span>
        </div>

        {/* Strictly Necessary */}
        <div className="rounded-xl border bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  {dict.cookies.necessaryTitle}
                </h3>
                <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-foreground-muted">
                  {dict.cookies.alwaysActive}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-foreground-muted">
                {dict.cookies.necessaryDesc}
              </p>
            </div>
            <input
              type="checkbox"
              checked
              disabled
              aria-label={dict.cookies.necessaryTitle}
              className="mt-1 size-4 shrink-0 accent-foreground"
            />
          </div>
        </div>

        {/* Optional UI Preferences */}
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border bg-surface p-4 transition-colors hover:border-border-strong">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {dict.cookies.preferencesTitle}
              </span>
              <span className="rounded-full border px-2 py-0.5 text-[10px] font-medium text-foreground-muted">
                {dict.cookies.optionalBadge}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-foreground-muted">
              {dict.cookies.preferencesDesc}
            </p>
          </div>
          <input
            type="checkbox"
            checked={allowPrefs}
            onChange={(e) => setAllowPrefs(e.target.checked)}
            className="mt-1 size-4 shrink-0 cursor-pointer accent-brand-500"
          />
        </label>

        {/* Compact verified inventory */}
        <div className="overflow-hidden rounded-xl border">
          <div className="divide-y">
            {STORAGE_INVENTORY.map((item) => (
              <div
                key={item.name}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]"
              >
                <div className="min-w-0">
                  <span className="font-mono font-medium text-foreground">
                    {item.name}
                  </span>
                  <span className="ml-2 text-foreground-subtle">
                    {item.storageType}
                  </span>
                </div>
                <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-foreground-muted">
                  {item.category === "necessary"
                    ? dict.cookies.necessaryBadge
                    : dict.cookies.optionalBadge}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
          <Link
            href={`/${locale}/legal/cookies`}
            onClick={closeModal}
            className="link text-xs"
          >
            {dict.cookies.policyLink}
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={essentialOnly}
              className="btn btn-secondary btn-sm"
            >
              {dict.cookies.essentialOnly}
            </button>
            <button
              type="button"
              onClick={() => savePreferences(allowPrefs)}
              className="btn btn-secondary btn-sm"
            >
              {dict.cookies.saveBtn}
            </button>
            <button
              type="button"
              onClick={acceptAll}
              className="btn btn-dark btn-sm"
            >
              {dict.cookies.acceptAllBtn}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
