import type { ReactNode } from "react";
import { AlertTriangle, Check, Info } from "lucide-react";
import { PrintButton } from "@/components/legal/PrintButton";
import {
  INFRASTRUCTURE_REGISTER,
  LAWFUL_BASES,
  RETENTION_SCHEDULE,
  STORAGE_INVENTORY,
} from "@/lib/legal/config";
import type { LegalDocument, LegalTableKey } from "@/lib/legal/documents";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/types";
import { cn } from "@/lib/utils";

function renderTable(tableKey: LegalTableKey, locale: Locale, dict: Dictionary) {
  if (tableKey === "storage") {
    const t = dict.legal.tables.storage;
    return (
      <div className="mt-4 overflow-x-auto rounded-xl border bg-surface">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
            <tr>
              <th className="px-4 py-3">{t.name}</th>
              <th className="px-4 py-3">{t.type}</th>
              <th className="px-4 py-3">{t.purpose}</th>
              <th className="px-4 py-3">{t.duration}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {STORAGE_INVENTORY.map((item) => (
              <tr key={item.name} className="align-top">
                <td className="px-4 py-3 font-mono font-medium text-foreground whitespace-nowrap">
                  {item.name}
                </td>
                <td className="px-4 py-3 text-foreground-muted">
                  <div>{item.storageType}</div>
                  <span className="mt-1 inline-block rounded bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium">
                    {item.category === "necessary"
                      ? dict.cookies.necessaryBadge
                      : dict.cookies.optionalBadge}
                  </span>
                </td>
                <td className="px-4 py-3 leading-relaxed text-foreground-muted">
                  {item.purpose[locale]}
                </td>
                <td className="px-4 py-3 leading-relaxed text-foreground-muted">
                  <div>{item.duration[locale]}</div>
                  <div className="mt-0.5 text-[11px] text-foreground-subtle">
                    {item.attributes[locale]}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (tableKey === "retention") {
    const t = dict.legal.tables.retention;
    return (
      <div className="mt-4 overflow-x-auto rounded-xl border bg-surface">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="border-b bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
            <tr>
              <th className="px-4 py-3">{t.category}</th>
              <th className="px-4 py-3">{t.duration}</th>
              <th className="px-4 py-3">{t.trigger}</th>
              <th className="px-4 py-3">{t.reason}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {RETENTION_SCHEDULE.map((row) => (
              <tr key={row.category.en} className="align-top">
                <td className="px-4 py-3 font-medium text-foreground">
                  {row.category[locale]}
                </td>
                <td className="px-4 py-3 text-foreground-muted">
                  {row.duration[locale]}
                </td>
                <td className="px-4 py-3 text-foreground-muted">
                  {row.trigger[locale]}
                </td>
                <td className="px-4 py-3 text-foreground-muted">
                  {row.reason[locale]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (tableKey === "lawfulBases") {
    const t = dict.legal.tables.lawfulBases;
    return (
      <div className="mt-4 overflow-x-auto rounded-xl border bg-surface">
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead className="border-b bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
            <tr>
              <th className="px-4 py-3">{t.activity}</th>
              <th className="px-4 py-3">{t.data}</th>
              <th className="px-4 py-3">{t.basis}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {LAWFUL_BASES.map((row) => (
              <tr key={row.activity.en} className="align-top">
                <td className="px-4 py-3 font-medium text-foreground">
                  {row.activity[locale]}
                </td>
                <td className="px-4 py-3 leading-relaxed text-foreground-muted">
                  {row.data[locale]}
                </td>
                <td className="px-4 py-3 leading-relaxed text-foreground-muted">
                  {row.basis[locale]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const t = dict.legal.tables.infrastructure;
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border bg-surface">
      <table className="w-full min-w-[640px] text-left text-xs">
        <thead className="border-b bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
          <tr>
            <th className="px-4 py-3">{t.provider}</th>
            <th className="px-4 py-3">{t.role}</th>
            <th className="px-4 py-3">{t.data}</th>
            <th className="px-4 py-3">{t.location}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {INFRASTRUCTURE_REGISTER.map((row) => (
            <tr key={row.provider} className="align-top">
              <td className="px-4 py-3 font-medium text-foreground">
                {row.provider}
              </td>
              <td className="px-4 py-3 leading-relaxed text-foreground-muted">
                {row.role[locale]}
              </td>
              <td className="px-4 py-3 leading-relaxed text-foreground-muted">
                {row.data[locale]}
              </td>
              <td className="px-4 py-3 leading-relaxed text-foreground-muted">
                <div className="font-medium text-foreground">
                  {row.location[locale]}
                </div>
                <div className="mt-0.5 text-[11px] text-foreground-subtle">
                  {row.safeguard[locale]}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LegalDocumentView({
  doc,
  locale,
  dict,
  topSlot,
}: {
  doc: LegalDocument;
  locale: Locale;
  dict: Dictionary;
  topSlot?: ReactNode;
}) {
  return (
    <article className="space-y-8">
      {/* Header */}
      <header className="space-y-4 border-b pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-full border bg-surface px-2.5 py-1 font-mono font-medium text-foreground">
              {dict.legal.versionLabel} {doc.version}
            </span>
            <span className="rounded-full border bg-surface px-2.5 py-1 text-foreground-muted">
              {dict.legal.effectiveLabel}: {doc.effectiveDate}
            </span>
            <span className="rounded-full border bg-surface px-2.5 py-1 text-foreground-muted">
              {dict.legal.jurisdictionLabel}: {dict.legal.jurisdictionValue}
            </span>
          </div>
          <PrintButton label={dict.legal.printBtn} />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {doc.title}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-foreground-muted sm:text-[15px]">
          {doc.subtitle}
        </p>
      </header>

      {/* At a glance summary */}
      <section className="card space-y-3 bg-surface-subtle/60 p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
          {dict.legal.atAGlanceTitle}
        </h2>
        <ul className="space-y-2 text-sm text-foreground">
          {doc.summaryPoints.map((pt) => (
            <li key={pt} className="flex items-start gap-2.5">
              <Check className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="leading-relaxed">{pt}</span>
            </li>
          ))}
        </ul>
      </section>

      {doc.callout && (
        <div
          className={cn(
            "flex items-start gap-3 rounded-xl border p-4 text-xs leading-relaxed sm:text-sm",
            doc.callout.tone === "warning"
              ? "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100"
              : "border-brand-200 bg-brand-50/60 text-foreground dark:border-brand-900/60 dark:bg-brand-950/20"
          )}
        >
          {doc.callout.tone === "warning" ? (
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          ) : (
            <Info className="mt-0.5 size-4 shrink-0 text-brand-700 dark:text-brand-400" />
          )}
          <div className="space-y-1">
            <p className="font-semibold">{doc.callout.title}</p>
            <p className="opacity-90">{doc.callout.body}</p>
          </div>
        </div>
      )}

      {topSlot}

      {/* Main content + sticky ToC */}
      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block print:hidden">
          <div className="sticky top-32 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
              {dict.legal.onThisPage}
            </p>
            <nav className="space-y-1 border-l pl-3 text-xs">
              {doc.sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="block py-1 text-foreground-muted transition-colors hover:text-foreground"
                >
                  {section.heading}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0 space-y-10">
          {doc.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-32 space-y-3"
            >
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                {section.heading}
              </h2>
              {section.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-sm leading-relaxed text-foreground-muted"
                >
                  {p}
                </p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground-muted">
                  {section.bullets.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              )}
              {section.tableKey && renderTable(section.tableKey, locale, dict)}
              {section.callout && (
                <div
                  className={cn(
                    "mt-3 flex items-start gap-3 rounded-xl border p-4 text-xs leading-relaxed sm:text-sm",
                    section.callout.tone === "warning"
                      ? "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100"
                      : "border-brand-200 bg-brand-50/50 text-foreground dark:border-brand-900/60 dark:bg-brand-950/20"
                  )}
                >
                  {section.callout.tone === "warning" ? (
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <Info className="mt-0.5 size-4 shrink-0 text-brand-700 dark:text-brand-400" />
                  )}
                  <div className="space-y-1">
                    <p className="font-semibold">{section.callout.title}</p>
                    <p className="opacity-90">{section.callout.body}</p>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
