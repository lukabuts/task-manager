import type { Locale } from "@/types";

export const LOCALES: Locale[] = ["en", "ka"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "organizer_locale";
export const TOKEN_COOKIE = "organizer_token";

export function isValidLocale(value: string): value is Locale {
  return value === "en" || value === "ka";
}
