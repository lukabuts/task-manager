import type { MetadataRoute } from "next";

const baseUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://task-manager.lukabuts.site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/en",
          "/ka",
          "/en/login",
          "/ka/login",
          "/en/register",
          "/ka/register",
          "/en/legal",
          "/ka/legal",
        ],
        disallow: ["/api/", "/admin", "/admin/", "/en/app/", "/ka/app/", "/en/invite/", "/ka/invite/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
