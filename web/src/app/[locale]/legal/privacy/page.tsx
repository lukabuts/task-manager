import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { getServerToken } from "@/lib/server-api";
import { getLegalDocument } from "@/lib/legal/documents";
import { LegalShell } from "@/components/legal/LegalShell";
import { LegalDocumentView } from "@/components/legal/LegalDocumentView";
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
  const doc = getLegalDocument(safeLocale, "privacy");

  return {
    title: doc.title,
    description: doc.subtitle,
    alternates: {
      canonical: `${baseUrl}/${safeLocale}/legal/privacy`,
      languages: {
        en: `${baseUrl}/en/legal/privacy`,
        ka: `${baseUrl}/ka/legal/privacy`,
      },
    },
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);
  const token = await getServerToken();
  const doc = getLegalDocument(safeLocale, "privacy");

  return (
    <LegalShell
      locale={safeLocale}
      dict={dict}
      active="privacy"
      isAuthenticated={Boolean(token)}
    >
      <LegalDocumentView doc={doc} locale={safeLocale} dict={dict} />
    </LegalShell>
  );
}
