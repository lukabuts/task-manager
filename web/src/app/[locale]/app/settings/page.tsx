import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { serverApiFetch } from "@/lib/server-api";
import { SettingsClient } from "@/components/settings/SettingsClient";
import type { Locale, OAuthProvidersMap, User } from "@/types";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);

  const [meRes, providersRes] = await Promise.all([
    serverApiFetch<{ user: User }>("/auth/me"),
    serverApiFetch<OAuthProvidersMap>("/auth/oauth/providers", {
      requireAuth: false,
    }),
  ]);

  if (!meRes.ok || !meRes.data) {
    redirect(`/${safeLocale}/login`);
  }

  const oauthProviders: OAuthProvidersMap = providersRes.data ?? {
    google: false,
    github: false,
  };

  return (
    <SettingsClient
      initialUser={meRes.data.user}
      oauthProviders={oauthProviders}
      locale={safeLocale}
      dict={dict}
    />
  );
}
