import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";

const baseUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://task-manager.lukabuts.site";

const publicRoutes = [
  "",
  "/login",
  "/register",
  "/legal",
  "/legal/privacy",
  "/legal/terms",
  "/legal/cookies",
  "/legal/data-protection",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const route of publicRoutes) {
    const languages = LOCALES.reduce<Record<string, string>>((acc, loc) => {
      acc[loc] = `${baseUrl}/${loc}${route}`;
      return acc;
    }, {});

    for (const locale of LOCALES) {
      entries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: route === "" ? "weekly" : "monthly",
        priority: route === "" ? 1.0 : 0.6,
        alternates: {
          languages: {
            ...languages,
            "x-default": `${baseUrl}/en${route}`,
          },
        },
      });
    }
  }

  return entries;
}
