"use client";

import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types";

export function LanguageSwitcher({
  locale,
  compact = false,
  className,
}: {
  locale: Locale;
  compact?: boolean;
  className?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  function switchTo(target: Locale) {
    if (target === locale) return;
    document.cookie = `organizer_locale=${target}; path=/; max-age=31536000; SameSite=Lax`;
    const segments = pathname.split("/");
    if (segments[1] === "en" || segments[1] === "ka") {
      segments[1] = target;
      router.push(segments.join("/") || `/${target}`);
    } else {
      router.push(`/${target}${pathname}`);
    }
  }

  return (
    <div
      className={cn(
        "inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-lg border bg-surface p-0.5 text-xs font-medium shadow-xs",
        className
      )}
      role="group"
      aria-label="Language switcher"
    >
      <button
        type="button"
        onClick={() => switchTo("en")}
        aria-pressed={locale === "en"}
        className={cn(
          "inline-flex h-full shrink-0 items-center whitespace-nowrap rounded-md transition-colors",
          compact ? "gap-1 px-1.5" : "gap-1.5 px-2",
          locale === "en"
            ? "bg-foreground text-surface"
            : "text-foreground-muted hover:text-foreground"
        )}
      >
        <img
          src="/images/united-states-flag-icon.svg"
          alt=""
          className={cn(
            "size-3.5 shrink-0 rounded-[2px]",
            compact && "hidden sm:block"
          )}
        />
        <span>{compact ? "EN" : "English"}</span>
      </button>
      <button
        type="button"
        onClick={() => switchTo("ka")}
        aria-pressed={locale === "ka"}
        className={cn(
          "inline-flex h-full shrink-0 items-center whitespace-nowrap rounded-md transition-colors",
          compact ? "gap-1 px-1.5" : "gap-1.5 px-2",
          locale === "ka"
            ? "bg-foreground text-surface"
            : "text-foreground-muted hover:text-foreground"
        )}
      >
        <img
          src="/images/georgia-flag-icon.svg"
          alt=""
          className={cn(
            "size-3.5 shrink-0 rounded-[2px]",
            compact && "hidden sm:block"
          )}
        />
        <span>{compact ? "ქარ" : "ქართული"}</span>
      </button>
    </div>
  );
}
