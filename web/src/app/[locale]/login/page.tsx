import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { getServerToken, serverApiFetch } from "@/lib/server-api";
import { AuthForm } from "@/components/auth/AuthForm";
import type { Locale, OAuthProvidersMap } from "@/types";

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
    title: dict.seo.loginTitle,
    description: dict.seo.loginDescription,
    alternates: {
      canonical: `${baseUrl}/${safeLocale}/login`,
      languages: {
        en: `${baseUrl}/en/login`,
        ka: `${baseUrl}/ka/login`,
      },
    },
  };
}

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const token = await getServerToken();
  if (token) {
    const meRes = await serverApiFetch<{
      user: { is_admin?: boolean };
      admin_oauth_active?: boolean;
    }>("/auth/me");
    if (meRes.ok && meRes.data?.user) {
      if (meRes.data.user.is_admin && meRes.data.admin_oauth_active) {
        redirect("/admin");
      }
      redirect(`/${safeLocale}/app`);
    }
  }

  const providersRes = await serverApiFetch<OAuthProvidersMap>(
    "/auth/oauth/providers",
    { requireAuth: false }
  );
  const oauthProviders: OAuthProvidersMap = providersRes.data ?? {
    google: false,
    github: false,
  };

  const dict = getDictionary(safeLocale);
  return (
    <Suspense fallback={null}>
      <AuthForm
        mode="login"
        locale={safeLocale}
        dict={dict}
        oauthProviders={oauthProviders}
      />
    </Suspense>
  );
}
