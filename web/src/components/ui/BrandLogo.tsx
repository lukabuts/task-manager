import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types";

export function BrandLogo({
  locale,
  href,
  showText = true,
  size = "md",
}: {
  locale: Locale;
  href?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const brandName = locale === "ka" ? "ორგანიზატორი" : "Organizer";
  const imgSize =
    size === "sm" ? "size-7" : size === "lg" ? "size-10" : "size-8";
  const textSize =
    size === "sm" ? "text-sm" : size === "lg" ? "text-lg" : "text-[15px]";

  const content = (
    <span
      className={cn(
        "inline-flex select-none items-center",
        size === "sm" ? "gap-2" : "gap-2.5"
      )}
    >
      <span
        className={cn(
          "relative shrink-0 overflow-hidden rounded-lg bg-brand-400 ring-1 ring-black/10 dark:ring-white/15",
          imgSize
        )}
      >
        <img
          src="/images/logo.png"
          alt={brandName}
          className="h-full w-full object-cover"
        />
      </span>
      {showText && (
        <span
          className={cn(
            "font-semibold tracking-tight text-foreground",
            textSize
          )}
        >
          {brandName}
        </span>
      )}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center rounded-lg">
        {content}
      </Link>
    );
  }
  return content;
}
