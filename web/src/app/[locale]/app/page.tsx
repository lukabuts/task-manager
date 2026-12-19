import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { serverApiFetch } from "@/lib/server-api";
import { getDailyQuote } from "@/lib/quotes";
import { DashboardClient } from "@/components/workspace/DashboardClient";
import type { DashboardPayload, Locale } from "@/types";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";

  const res = await serverApiFetch<DashboardPayload>("/dashboard");
  if (!res.ok || !res.data) {
    redirect(`/${safeLocale}/login`);
  }

  const dict = getDictionary(safeLocale);
  const quote = getDailyQuote(safeLocale);

  return (
    <DashboardClient
      data={res.data}
      quote={quote}
      locale={safeLocale}
      dict={dict}
    />
  );
}
