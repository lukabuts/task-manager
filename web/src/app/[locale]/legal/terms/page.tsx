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
  const doc = getLegalDocument(safeLocale, "terms");

  return {
    title: doc.title,
    description: doc.subtitle,
    alternates: {
      canonical: `${baseUrl}/${safeLocale}/legal/terms`,
      languages: {
        en: `${baseUrl}/en/legal/terms`,
        ka: `${baseUrl}/ka/legal/terms`,
      },
    },
  };
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);
  const token = await getServerToken();
  const doc = getLegalDocument(safeLocale, "terms");

  return (
    <LegalShell
      locale={safeLocale}
      dict={dict}
      active="terms"
      isAuthenticated={Boolean(token)}
    >
      <LegalDocumentView doc={doc} locale={safeLocale} dict={dict} />
    </LegalShell>
  );
}
