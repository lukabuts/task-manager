import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { CookieSettingsLink } from "@/components/legal/CookieSettingsLink";
import { cn } from "@/lib/utils";
import { LEGAL_CONTACT_EMAIL, LEGAL_LOCATION } from "@/lib/legal/config";
import type { LegalDocSlug } from "@/lib/legal/documents";
import type { Dictionary } from "@/i18n";
import type { Locale } from "@/types";

export function LegalShell({
  locale,
  dict,
  active,
  isAuthenticated,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  active: "overview" | LegalDocSlug;
  isAuthenticated: boolean;
  children: ReactNode;
}) {
  const navItems: Array<{
    key: "overview" | LegalDocSlug;
    href: string;
    label: string;
  }> = [
    { key: "overview", href: `/${locale}/legal`, label: dict.legal.overviewTab },
    {
      key: "privacy",
      href: `/${locale}/legal/privacy`,
      label: dict.footer.privacy,
    },
    { key: "terms", href: `/${locale}/legal/terms`, label: dict.footer.terms },
    {
      key: "cookies",
      href: `/${locale}/legal/cookies`,
      label: dict.footer.cookies,
    },
    {
      key: "data-protection",
      href: `/${locale}/legal/data-protection`,
      label: dict.footer.dataProtection,
    },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo locale={locale} href={`/${locale}`} size="sm" />
            <span className="hidden text-border-strong sm:inline">/</span>
            <Link
              href={`/${locale}/legal`}
              className="hidden truncate text-xs font-medium text-foreground-muted hover:text-foreground sm:inline"
            >
              {dict.legal.centerTitle}
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href={`/${locale}`}
              className="btn btn-ghost btn-sm hidden md:inline-flex"
            >
              <ArrowLeft className="size-3.5" />
              {dict.legal.backHome}
            </Link>
            <LanguageSwitcher locale={locale} compact />
            <ThemeToggle />
            {isAuthenticated ? (
              <Link
                href={`/${locale}/app`}
                className="btn btn-primary btn-sm"
              >
                {dict.nav.openApp}
                <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <Link
                href={`/${locale}/login`}
                className="btn btn-dark btn-sm"
              >
                {dict.nav.login}
              </Link>
            )}
          </div>
        </div>

        {/* Sub-navigation pills */}
        <div className="border-t bg-surface-subtle/50">
          <nav
            aria-label={dict.legal.legalNavLabel}
            className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 scrollbar-none sm:px-6"
          >
            {navItems.map((item) => {
              const isActive = active === item.key;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-surface text-foreground shadow-xs border"
                      : "text-foreground-muted hover:bg-surface/60 hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t bg-surface py-8 print:hidden">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-foreground-muted sm:flex-row sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-2 text-center sm:text-left">
            <span className="font-semibold text-foreground">
              {dict.brand.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{LEGAL_LOCATION[locale]}</span>
            <span aria-hidden="true">·</span>
            <a
              href={`mailto:${LEGAL_CONTACT_EMAIL}`}
              className="hover:text-foreground"
            >
              {LEGAL_CONTACT_EMAIL}
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              href={`/${locale}/legal/privacy`}
              className="hover:text-foreground"
            >
              {dict.footer.privacy}
            </Link>
            <Link
              href={`/${locale}/legal/terms`}
              className="hover:text-foreground"
            >
              {dict.footer.terms}
            </Link>
            <Link
              href={`/${locale}/legal/cookies`}
              className="hover:text-foreground"
            >
              {dict.footer.cookies}
            </Link>
            <Link
              href={`/${locale}/legal/data-protection`}
              className="hover:text-foreground"
            >
              {dict.footer.dataProtection}
            </Link>
            <CookieSettingsLink label={dict.cookies.footerTrigger} />
          </div>
        </div>
      </footer>
    </div>
  );
}
