"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { useStorageConsent } from "@/components/providers/StorageConsentProvider";
import { useToast } from "@/components/ui/Toast";
import { LEGAL_CONTACT_EMAIL, PDPS_URL } from "@/lib/legal/config";
import type { Dictionary } from "@/i18n";
import type { LegalStatus, Locale, User, UserConsentRecord } from "@/types";

export function PrivacyDataSection({
  user,
  locale,
  dict,
  onGoToDelete,
}: {
  user: User;
  locale: Locale;
  dict: Dictionary;
  onGoToDelete: () => void;
}) {
  const { toast } = useToast();
  const { hydrated, preferencesAllowed, gpcEnabled, openModal } =
    useStorageConsent();

  const [exporting, setExporting] = useState(false);
  const [exportErr, setExportErr] = useState<string | null>(null);
  const [loadingConsents, setLoadingConsents] = useState(true);
  const [legalStatus, setLegalStatus] = useState<LegalStatus | null>(
    user.legal ?? null
  );
  const [history, setHistory] = useState<UserConsentRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoadingConsents(true);
    apiFetch<{ legal: LegalStatus; history: UserConsentRecord[] }>(
      "/legal/consents"
    )
      .then((res) => {
        if (cancelled) return;
        setLegalStatus(res.legal);
        setHistory(res.history);
      })
      .catch(() => {
        // leave fallback state from user.legal
      })
      .finally(() => {
        if (!cancelled) setLoadingConsents(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleExport() {
    setExporting(true);
    setExportErr(null);
    try {
      const res = await fetch("/api/proxy/legal/export", {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      if (!res.ok) {
        const text = await res.text();
        let message = dict.common.errorGeneric;
        try {
          const parsed = JSON.parse(text) as { message?: string };
          if (parsed?.message) message = parsed.message;
        } catch {
          // keep fallback
        }
        throw new ApiError(message, res.status);
      }

      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const match = cd.match(/filename="?([^";]+)"?/i);
      const today = new Date().toISOString().slice(0, 10);
      const filename =
        match?.[1] || `organizer-personal-data-export-${today}.json`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast(dict.settings.privacy.exportSuccess);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : dict.common.errorGeneric;
      setExportErr(msg);
      toast(msg, "error");
    } finally {
      setExporting(false);
    }
  }

  function formatDate(iso: string | null) {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  const p = dict.settings.privacy;
  const docLabels = p.docTypeLabels as Record<string, string>;
  const actionLabels = p.actionLabels as Record<string, string>;
  const sourceLabels = p.sourceLabels as Record<string, string>;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Intro */}
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-foreground">{p.title}</h2>
        <p className="text-xs leading-relaxed text-foreground-muted sm:text-sm">
          {p.subtitle}
        </p>
      </div>

      {/* Download Personal Data Export */}
      <section className="card space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <h3 className="section-title">{p.exportTitle}</h3>
          <p className="text-xs leading-relaxed text-foreground-muted">
            {p.exportDesc}
          </p>
        </div>

        {exportErr && (
          <div role="alert" className="alert-error">
            {exportErr}
          </div>
        )}

        <div>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="btn btn-primary"
          >
            {exporting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            <span>{exporting ? p.exporting : p.exportBtn}</span>
          </button>
        </div>
      </section>

      {/* Consent & Acceptance History */}
      <section className="card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="section-title">{p.consentsTitle}</h3>
            <p className="text-xs leading-relaxed text-foreground-muted">
              {p.consentsDesc}
            </p>
          </div>
          {legalStatus && (
            <span
              className={
                legalStatus.accepted
                  ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
              }
            >
              <CheckCircle2 className="size-3.5" />
              <span>
                {legalStatus.accepted ? p.acceptedBadge : p.pendingBadge}
                {legalStatus.terms_version
                  ? ` · v${legalStatus.terms_version}`
                  : ""}
              </span>
            </span>
          )}
        </div>

        {loadingConsents ? (
          <div className="flex items-center gap-2 py-4 text-xs text-foreground-subtle">
            <Loader2 className="size-3.5 animate-spin" />
            <span>{dict.common.loading}</span>
          </div>
        ) : history.length === 0 ? (
          <p className="text-xs text-foreground-subtle">{p.noConsents}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-b bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                <tr>
                  <th className="px-3.5 py-2.5">{p.colDocument}</th>
                  <th className="px-3.5 py-2.5">{p.colVersion}</th>
                  <th className="px-3.5 py-2.5">{p.colAction}</th>
                  <th className="px-3.5 py-2.5">{p.colSource}</th>
                  <th className="px-3.5 py-2.5">{p.colDate}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {history.map((row) => (
                  <tr key={row.id}>
                    <td className="px-3.5 py-2.5 font-medium text-foreground">
                      {docLabels[row.document_type] || row.document_type}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-foreground-muted">
                      v{row.document_version}
                    </td>
                    <td className="px-3.5 py-2.5 text-foreground-muted">
                      {actionLabels[row.action] || row.action}
                    </td>
                    <td className="px-3.5 py-2.5 text-foreground-muted">
                      {sourceLabels[row.source] || row.source}
                    </td>
                    <td className="px-3.5 py-2.5 text-foreground-subtle whitespace-nowrap">
                      {formatDate(row.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Browser Storage Controls */}
      <section className="card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="section-title">{p.storageTitle}</h3>
            <p className="text-xs leading-relaxed text-foreground-muted">
              {p.storageDesc}
            </p>
          </div>
          <span className="rounded-full border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-foreground">
            {!hydrated
              ? "..."
              : preferencesAllowed
              ? p.storageAllAccepted
              : p.storageEssentialOnly}
          </span>
        </div>

        <p className="flex items-center gap-1.5 text-xs text-foreground-muted">
          <ShieldCheck className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            {hydrated && gpcEnabled
              ? p.gpcDetectedLabel
              : p.gpcNotDetectedLabel}
          </span>
        </p>

        <div>
          <button
            type="button"
            onClick={openModal}
            className="btn btn-secondary btn-sm"
          >
            <SlidersHorizontal className="size-3.5" />
            <span>{p.storageManageBtn}</span>
          </button>
        </div>
      </section>

      {/* Legal Docs & Controller Contact */}
      <section className="card space-y-4 p-5 sm:p-6">
        <div className="space-y-1">
          <h3 className="section-title">{p.docsTitle}</h3>
          <p className="text-xs leading-relaxed text-foreground-muted">
            {p.docsDesc}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/${locale}/legal/privacy`}
            className="btn btn-secondary btn-sm"
          >
            <FileText className="size-3.5" />
            <span>{dict.footer.privacy}</span>
          </Link>
          <Link
            href={`/${locale}/legal/terms`}
            className="btn btn-secondary btn-sm"
          >
            <FileText className="size-3.5" />
            <span>{dict.footer.terms}</span>
          </Link>
          <Link
            href={`/${locale}/legal/cookies`}
            className="btn btn-secondary btn-sm"
          >
            <FileText className="size-3.5" />
            <span>{dict.footer.cookies}</span>
          </Link>
          <Link
            href={`/${locale}/legal/data-protection`}
            className="btn btn-secondary btn-sm"
          >
            <FileText className="size-3.5" />
            <span>{dict.footer.dataProtection}</span>
          </Link>
        </div>

        <div className="flex flex-wrap gap-4 border-t pt-3 text-xs text-foreground-muted">
          <div className="space-y-0.5">
            <p className="text-[11px] font-medium text-foreground-subtle">
              {p.contactLabel}
            </p>
            <a
              href={`mailto:${LEGAL_CONTACT_EMAIL}`}
              className="inline-flex items-center gap-1.5 font-medium text-foreground hover:underline"
            >
              <Mail className="size-3.5" />
              {LEGAL_CONTACT_EMAIL}
            </a>
          </div>
          <div className="space-y-0.5">
            <p className="text-[11px] font-medium text-foreground-subtle">
              {p.supervisoryLabel}
            </p>
            <a
              href={PDPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-foreground hover:underline"
            >
              pdps.ge
              <ExternalLink className="size-3" />
            </a>
          </div>
        </div>
      </section>

      {/* Right to Erasure link */}
      <section className="card space-y-3 border-rose-200 bg-rose-50/40 p-5 dark:border-rose-900/60 dark:bg-rose-950/20 sm:p-6">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            {p.erasureTitle}
          </h3>
          <p className="text-xs leading-relaxed text-foreground-muted">
            {p.erasureDesc}
          </p>
        </div>
        <div>
          <button
            type="button"
            onClick={onGoToDelete}
            className="btn btn-danger btn-sm"
          >
            <Trash2 className="size-3.5" />
            <span>{p.erasureBtn}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
