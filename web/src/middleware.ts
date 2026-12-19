import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_COOKIE,
  LOCALES,
} from "./i18n/config";

const PUBLIC_FILE = /\.(.*)$/;

function detectLocale(request: NextRequest): string {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  if (cookieLocale && isValidLocale(cookieLocale)) {
    return cookieLocale;
  }

  const acceptLanguage = request.headers.get("accept-language") || "";
  if (acceptLanguage.toLowerCase().includes("ka")) {
    return "ka";
  }

  return DEFAULT_LOCALE;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname.startsWith("/storage") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname === "/favicon.ico" ||
    PUBLIC_FILE.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Redirect locale-prefixed /en/admin or /ka/admin straight to /admin
  const localeAdminMatch = pathname.match(/^\/(en|ka)\/admin(\/.*)?$/);
  if (localeAdminMatch) {
    const forwardedHost =
      request.headers.get("x-forwarded-host") || request.headers.get("host");
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    const publicOrigin =
      forwardedHost &&
      !forwardedHost.startsWith("127.0.0.1") &&
      !forwardedHost.startsWith("localhost")
        ? `${forwardedProto}://${forwardedHost}`
        : process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
    const sub = localeAdminMatch[2] || "";
    return NextResponse.redirect(
      new URL(`/admin${sub}${request.nextUrl.search}`, publicOrigin)
    );
  }

  // Redirect convenience legal paths to /{locale}/legal/{slug}
  const legalShortMatch = pathname.match(
    /^(?:\/(en|ka))?\/(privacy|terms|cookies|data-protection)\/?$/
  );
  if (legalShortMatch) {
    const loc = legalShortMatch[1] || detectLocale(request);
    const slug = legalShortMatch[2];
    const forwardedHost =
      request.headers.get("x-forwarded-host") || request.headers.get("host");
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    const publicOrigin =
      forwardedHost &&
      !forwardedHost.startsWith("127.0.0.1") &&
      !forwardedHost.startsWith("localhost")
        ? `${forwardedProto}://${forwardedHost}`
        : process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
    return NextResponse.redirect(
      new URL(`/${loc}/legal/${slug}${request.nextUrl.search}`, publicOrigin)
    );
  }

  const pathnameHasLocale = LOCALES.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  );

  if (pathnameHasLocale) {
    const activeLocale = pathname.split("/")[1];
    const response = NextResponse.next();
    if (request.cookies.get(LOCALE_COOKIE)?.value !== activeLocale) {
      response.cookies.set(LOCALE_COOKIE, activeLocale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
    return response;
  }

  const locale = detectLocale(request);
  const targetPath = pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
  const forwardedHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const publicOrigin =
    forwardedHost && !forwardedHost.startsWith("127.0.0.1") && !forwardedHost.startsWith("localhost")
      ? `${forwardedProto}://${forwardedHost}`
      : process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

  const redirectUrl = new URL(
    `${targetPath}${request.nextUrl.search}`,
    publicOrigin
  );
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|images|storage|favicon.ico|robots.txt|sitemap.xml).*)",
  ],
};
