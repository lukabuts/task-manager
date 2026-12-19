import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Cookie,
  ExternalLink,
  FileText,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { getServerToken } from "@/lib/server-api";
import { getAllLegalDocuments } from "@/lib/legal/documents";
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_LOCATION,
  LEGAL_OPERATOR,
  PDPS_URL,
} from "@/lib/legal/config";
import { LegalShell } from "@/components/legal/LegalShell";
import { CookieSettingsLink } from "@/components/legal/CookieSettingsLink";
import type { Locale } from "@/types";

export const dynamic = "force-dynamic";

const baseUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://task-manager.lukabuts.site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);

  return {
    title: dict.legal.centerTitle,
    description: dict.legal.centerSubtitle,
    alternates: {
      canonical: `${baseUrl}/${safeLocale}/legal`,
      languages: {
        en: `${baseUrl}/en/legal`,
        ka: `${baseUrl}/ka/legal`,
      },
    },
  };
}

const docIcons = {
  privacy: ShieldCheck,
  terms: Scale,
  cookies: Cookie,
  "data-protection": Lock,
};

export default async function LegalCenterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);
  const token = await getServerToken();
  const docs = getAllLegalDocuments(safeLocale);

  return (
    <LegalShell
      locale={safeLocale}
      dict={dict}
      active="overview"
      isAuthenticated={Boolean(token)}
    >
      <div className="space-y-10">
        {/* Hero */}
        <header className="max-w-3xl space-y-3">
          <p className="eyebrow">{dict.brand.name}</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {dict.legal.centerTitle}
          </h1>
          <p className="text-sm leading-relaxed text-foreground-muted sm:text-base">
            {dict.legal.centerSubtitle}
          </p>
        </header>

        {/* Highlights 4-card grid */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {dict.legal.highlights.map((item) => (
            <div key={item.title} className="card space-y-2 p-5">
              <h2 className="text-sm font-semibold text-foreground">
                {item.title}
              </h2>
              <p className="text-xs leading-relaxed text-foreground-muted">
                {item.desc}
              </p>
            </div>
          ))}
        </section>

        {/* Documents grid */}
        <section className="grid gap-4 md:grid-cols-2">
          {docs.map((doc) => {
            const Icon = docIcons[doc.slug] || FileText;
            return (
              <Link
                key={doc.slug}
                href={`/${safeLocale}/legal/${doc.slug}`}
                className="card group flex flex-col justify-between gap-4 p-6 transition-colors hover:border-border-strong"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex size-9 items-center justify-center rounded-lg border bg-surface-subtle text-foreground-muted">
                      <Icon className="size-4" />
                    </span>
                    <span className="rounded-full border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] text-foreground-muted">
                      v{doc.version}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-base font-semibold text-foreground">
                      {doc.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-foreground-muted">
                      {doc.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t pt-3 text-xs font-medium text-foreground">
                  <span>{dict.legal.openDocument}</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </section>

        {/* Controller & Supervisory Authority */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="card space-y-3 p-6">
            <h2 className="section-title">{dict.legal.controllerTitle}</h2>
            <div className="space-y-1.5 text-xs leading-relaxed text-foreground-muted">
              <p className="font-medium text-foreground">
                {LEGAL_OPERATOR[safeLocale]}
              </p>
              <p>{LEGAL_LOCATION[safeLocale]}</p>
              <p>{dict.legal.controllerStatus}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`mailto:${LEGAL_CONTACT_EMAIL}`}
                className="btn btn-secondary btn-sm"
              >
                <Mail className="size-3.5" />
                <span>{LEGAL_CONTACT_EMAIL}</span>
              </a>
              <CookieSettingsLink
                label={dict.cookies.footerTrigger}
                className="btn btn-ghost btn-sm border"
              />
            </div>
          </div>

          <div className="card space-y-3 p-6">
            <h2 className="section-title">{dict.legal.supervisoryTitle}</h2>
            <p className="text-xs leading-relaxed text-foreground-muted">
              {dict.legal.supervisoryDesc}
            </p>
            <div className="pt-1">
              <a
                href={PDPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <span>{dict.legal.visitPdps}</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </section>
      </div>
    </LegalShell>
  );
}
