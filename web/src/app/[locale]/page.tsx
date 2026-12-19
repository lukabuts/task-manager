import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Columns3,
  Command,
  Globe2,
  Inbox,
  Layers,
  Users,
} from "lucide-react";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { getServerToken } from "@/lib/server-api";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { InteractiveHeroPreview } from "@/components/landing/InteractiveHeroPreview";
import { FaqSection } from "@/components/landing/FaqSection";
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
    title: dict.seo.homeTitle,
    description: dict.seo.homeDescription,
    alternates: {
      canonical: `${baseUrl}/${safeLocale}`,
      languages: {
        en: `${baseUrl}/en`,
        ka: `${baseUrl}/ka`,
        "x-default": `${baseUrl}/en`,
      },
    },
  };
}

const featureIcons = [Columns3, Users, Layers, Command, Inbox, Globe2];

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);
  const token = await getServerToken();
  const isAuthenticated = Boolean(token);

  const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: dict.brand.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    inLanguage: [safeLocale, safeLocale === "ka" ? "en" : "ka"],
    description: dict.seo.homeDescription,
    url: `${baseUrl}/${safeLocale}`,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: dict.landing.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 btn btn-dark btn-sm"
      >
        {dict.landing.skipToContent}
      </a>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <div className="min-w-0 shrink-0">
            <BrandLogo locale={safeLocale} href={`/${safeLocale}`} size="sm" />
          </div>

          <nav
            aria-label={dict.landing.navMenu}
            className="hidden md:flex items-center gap-7 text-sm font-medium text-foreground-muted"
          >
            <a
              href="#features"
              className="transition-colors hover:text-foreground"
            >
              {dict.nav.features}
            </a>
            <a
              href="#workflows"
              className="transition-colors hover:text-foreground"
            >
              {dict.nav.workflows}
            </a>
            <a href="#faq" className="transition-colors hover:text-foreground">
              {dict.nav.faq}
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher locale={safeLocale} compact />
            <ThemeToggle />

            {isAuthenticated ? (
              <Link
                href={`/${safeLocale}/app`}
                className="btn btn-primary btn-sm"
              >
                {dict.nav.openApp}
                <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href={`/${safeLocale}/login`}
                  className="btn btn-ghost btn-sm px-2 sm:px-2.5"
                >
                  {dict.nav.login}
                </Link>
                <Link
                  href={`/${safeLocale}/register`}
                  className="btn btn-dark btn-sm hidden sm:inline-flex"
                >
                  {dict.nav.getStarted}
                  <ArrowRight className="size-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section className="pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-foreground sm:text-5xl">
                {dict.landing.heroTitle}
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-foreground-muted sm:text-[17px]">
                {dict.landing.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={
                    isAuthenticated
                      ? `/${safeLocale}/app`
                      : `/${safeLocale}/register`
                  }
                  className="btn btn-primary btn-lg"
                >
                  {isAuthenticated
                    ? dict.nav.openApp
                    : dict.landing.heroPrimaryCta}
                  <ArrowRight className="size-4" />
                </Link>
                <a href="#preview" className="btn btn-secondary btn-lg">
                  {dict.landing.heroSecondaryCta}
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-foreground-muted">
                {[
                  dict.landing.heroTrust1,
                  dict.landing.heroTrust2,
                  dict.landing.heroTrust3,
                ].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-12 sm:mt-16">
              <InteractiveHeroPreview locale={safeLocale} dict={dict} />
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="border-t bg-surface-subtle/50 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="eyebrow">{dict.landing.featuresBadge}</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {dict.landing.featuresTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-foreground-muted sm:text-base">
                {dict.landing.featuresSubtitle}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-2 lg:grid-cols-3">
              {dict.landing.features.map((feat, idx) => {
                const Icon = featureIcons[idx % featureIcons.length];
                return (
                  <article
                    key={feat.title}
                    className="bg-surface p-6 sm:p-7"
                  >
                    <div className="mb-4 inline-flex size-9 items-center justify-center rounded-lg border bg-surface-subtle text-foreground-muted">
                      <Icon className="size-4" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-foreground">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-foreground-muted">
                      {feat.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="workflows" className="border-t py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="eyebrow">{dict.landing.stepsBadge}</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {dict.landing.stepsTitle}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {dict.landing.steps.map((s) => (
                <div
                  key={s.step}
                  className="border-t-2 border-foreground/15 pt-5"
                >
                  <span className="font-mono text-xs font-medium text-foreground-subtle">
                    {s.step}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-foreground">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-foreground-muted">
                    {s.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t bg-surface-subtle/50 py-16 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="mb-8 text-center sm:mb-10">
              <p className="eyebrow">{dict.landing.faqBadge}</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {dict.landing.faqTitle}
              </h2>
            </div>

            <FaqSection items={dict.landing.faqs} />
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t py-16 sm:py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="rounded-2xl border bg-surface px-6 py-12 text-center shadow-card sm:px-14">
              <div className="mx-auto max-w-xl">
                <p className="eyebrow">{dict.brand.tagline}</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {dict.landing.ctaTitle}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-foreground-muted sm:text-base">
                  {dict.landing.ctaSubtitle}
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Link
                    href={
                      isAuthenticated
                        ? `/${safeLocale}/app`
                        : `/${safeLocale}/register`
                    }
                    className="btn btn-primary btn-lg"
                  >
                    {isAuthenticated ? dict.nav.openApp : dict.landing.ctaButton}
                    <ArrowRight className="size-4" />
                  </Link>
                  {!isAuthenticated && (
                    <Link
                      href={`/${safeLocale}/login`}
                      className="btn btn-secondary btn-lg"
                    >
                      {dict.nav.login}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 text-xs text-foreground-muted sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <BrandLogo locale={safeLocale} href={`/${safeLocale}`} size="sm" />
              <span className="hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span>{dict.landing.footerCopy}</span>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href={`/${safeLocale}/login`}
                className="transition-colors hover:text-foreground"
              >
                {dict.nav.login}
              </Link>
              <Link
                href={`/${safeLocale}/register`}
                className="transition-colors hover:text-foreground"
              >
                {dict.nav.getStarted}
              </Link>
              <LanguageSwitcher locale={safeLocale} compact />
            </div>
          </div>

          <nav
            aria-label={dict.legal.legalNavLabel}
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t pt-4 text-[11px] sm:justify-between"
          >
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
              <Link
                href={`/${safeLocale}/legal`}
                className="transition-colors hover:text-foreground"
              >
                {dict.footer.legalCenter}
              </Link>
              <Link
                href={`/${safeLocale}/legal/privacy`}
                className="transition-colors hover:text-foreground"
              >
                {dict.footer.privacy}
              </Link>
              <Link
                href={`/${safeLocale}/legal/terms`}
                className="transition-colors hover:text-foreground"
              >
                {dict.footer.terms}
              </Link>
              <Link
                href={`/${safeLocale}/legal/cookies`}
                className="transition-colors hover:text-foreground"
              >
                {dict.footer.cookies}
              </Link>
              <Link
                href={`/${safeLocale}/legal/data-protection`}
                className="transition-colors hover:text-foreground"
              >
                {dict.footer.dataProtection}
              </Link>
            </div>
            <CookieSettingsLink label={dict.cookies.footerTrigger} />
          </nav>
        </div>
      </footer>
    </div>
  );
}
