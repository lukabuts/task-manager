import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { serverApiFetch } from "@/lib/server-api";
import { SettingsClient } from "@/components/settings/SettingsClient";
import type { Locale, User } from "@/types";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);

  const meRes = await serverApiFetch<{ user: User }>("/auth/me");
  if (!meRes.ok || !meRes.data) {
    redirect(`/${safeLocale}/login`);
  }

  return (
    <SettingsClient
      initialUser={meRes.data.user}
      locale={safeLocale}
      dict={dict}
    />
  );
}
