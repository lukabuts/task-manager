import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { getServerToken } from "@/lib/server-api";
import { AuthForm } from "@/components/auth/AuthForm";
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
    redirect(`/${safeLocale}/app`);
  }

  const dict = getDictionary(safeLocale);
  return (
    <Suspense fallback={null}>
      <AuthForm mode="login" locale={safeLocale} dict={dict} />
    </Suspense>
  );
}
