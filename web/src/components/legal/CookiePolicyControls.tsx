"use client";

import { ShieldCheck, SlidersHorizontal, Trash2 } from "lucide-react";
import { useStorageConsent } from "@/components/providers/StorageConsentProvider";
import { useToast } from "@/components/ui/Toast";
import type { Dictionary } from "@/i18n";

export function CookiePolicyControls({ dict }: { dict: Dictionary }) {
  const {
    hydrated,
    decided,
    preferencesAllowed,
    gpcEnabled,
    openModal,
    clearOptionalCache,
  } = useStorageConsent();
  const { toast } = useToast();

  function handleClear() {
    clearOptionalCache();
    toast(dict.cookies.cacheClearedMsg);
  }

  return (
    <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between print:hidden">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-foreground">
            {dict.cookies.currentStatusLabel}:
          </p>
          <span className="rounded-full border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-foreground">
            {!hydrated
              ? "..."
              : !decided
              ? dict.cookies.statusNotDecided
              : preferencesAllowed
              ? dict.cookies.statusDecidedPrefs
              : dict.cookies.statusDecidedEssential}
          </span>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-foreground-muted">
          <ShieldCheck className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            {hydrated && gpcEnabled
              ? dict.cookies.gpcActive
              : dict.cookies.gpcInactive}
          </span>
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleClear}
          className="btn btn-secondary btn-sm"
        >
          <Trash2 className="size-3.5" />
          <span>{dict.cookies.clearCacheBtn}</span>
        </button>
        <button
          type="button"
          onClick={openModal}
          className="btn btn-primary btn-sm"
        >
          <SlidersHorizontal className="size-3.5" />
          <span>{dict.cookies.footerTrigger}</span>
        </button>
      </div>
    </section>
  );
}
