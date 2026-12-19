import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import {
  IBM_Plex_Sans,
  Inter,
  JetBrains_Mono,
  Lora,
  Noto_Sans_Georgian,
  Noto_Serif_Georgian,
  Nunito,
  Plus_Jakarta_Sans,
  Space_Grotesk,
} from "next/font/google";
import { isValidLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { StorageConsentProvider } from "@/components/providers/StorageConsentProvider";
import { CookieNoticeBanner } from "@/components/legal/CookieNoticeBanner";
import { CookiePreferencesModal } from "@/components/legal/CookiePreferencesModal";
import { ToastProvider } from "@/components/ui/Toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const georgian = Noto_Sans_Georgian({
  subsets: ["georgian"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-georgian",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  preload: false,
});

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
  preload: false,
});

const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
  preload: false,
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
  preload: false,
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
  preload: false,
});

const georgianSerif = Noto_Serif_Georgian({
  subsets: ["georgian"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-georgian-serif",
  display: "swap",
  preload: false,
});

const baseUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://task-manager.lukabuts.site";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#131211" },
  ],
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const safeLocale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: dict.seo.homeTitle,
      template: `%s · ${dict.brand.name}`,
    },
    description: dict.seo.homeDescription,
    keywords: dict.seo.homeKeywords,
    applicationName: dict.brand.name,
    icons: {
      icon: "/images/icon.png",
      apple: "/images/logo.png",
    },
    openGraph: {
      type: "website",
      locale: safeLocale === "ka" ? "ka_GE" : "en_US",
      alternateLocale: safeLocale === "ka" ? ["en_US"] : ["ka_GE"],
      siteName: dict.brand.name,
      title: dict.seo.homeTitle,
      description: dict.seo.homeDescription,
    },
    twitter: {
      card: "summary_large_image",
      title: dict.seo.homeTitle,
      description: dict.seo.homeDescription,
    },
  };
}

const themeScript = `
(function() {
  try {
    var root = document.documentElement;
    var allowPrefs = true;
    var consentRaw = localStorage.getItem('organizer_storage_prefs');
    if (consentRaw) {
      var consentParsed = JSON.parse(consentRaw);
      if (consentParsed && consentParsed.preferences === false) {
        allowPrefs = false;
      }
    }
    var stored = allowPrefs ? localStorage.getItem('organizer_theme') : null;
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored === 'dark' || ((!stored || stored === 'system') && prefersDark);
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    var rawApp = allowPrefs ? localStorage.getItem('organizer_appearance') : null;
    var app = rawApp ? JSON.parse(rawApp) : null;
    root.dataset.palette = (app && app.palette) || 'amber';
    root.dataset.surfaceTint = (app && app.surface_tint) || 'tinted';
    root.dataset.font = (app && app.font_family) || 'inter';
    root.dataset.fontScale = (app && app.font_scale) || 'md';
    root.dataset.radius = (app && app.radius) || 'default';
    root.dataset.density = (app && app.density) || 'comfortable';

    if (allowPrefs && app && app.palette === 'custom') {
      var rawVars = localStorage.getItem('organizer_custom_vars');
      if (rawVars) {
        var parsedVars = JSON.parse(rawVars);
        var active = isDark ? parsedVars.dark : parsedVars.light;
        if (active && typeof active === 'object') {
          for (var k in active) {
            if (Object.prototype.hasOwnProperty.call(active, k)) {
              root.style.setProperty(k, active[k]);
            }
          }
        }
      }
    }
  } catch (e) {}
})();
`;

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }
  const dict = getDictionary(locale);

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${inter.variable} ${georgian.variable} ${mono.variable} ${jakarta.variable} ${grotesk.variable} ${plex.variable} ${lora.variable} ${nunito.variable} ${georgianSerif.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh font-sans">
        <StorageConsentProvider>
          <ThemeProvider>
            <ToastProvider>
              {children}
              <CookieNoticeBanner locale={locale} dict={dict} />
              <CookiePreferencesModal locale={locale} dict={dict} />
            </ToastProvider>
          </ThemeProvider>
        </StorageConsentProvider>
      </body>
    </html>
  );
}
