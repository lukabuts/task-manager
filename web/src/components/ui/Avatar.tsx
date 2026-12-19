import { cn, getInitials } from "@/lib/utils";

const AVATAR_PALETTES = [
  "bg-stone-200/80 text-stone-800 dark:bg-stone-800 dark:text-stone-200",
  "bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-200",
  "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-200",
  "bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200",
  "bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-200",
  "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-indigo-200",
];

function pickPalette(name?: string | null): string {
  if (!name) return AVATAR_PALETTES[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function Avatar({
  name,
  photo,
  size = "sm",
  className,
}: {
  name?: string | null;
  photo?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "xs"
      ? "size-5 text-[10px]"
      : size === "sm"
      ? "size-7 text-[11px]"
      : size === "lg"
      ? "size-12 text-base"
      : "size-9 text-xs";

  if (photo) {
    return (
      <img
        src={photo}
        alt={name || "User"}
        className={cn(
          "shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/15",
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <span
      title={name || undefined}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold ring-1 ring-inset ring-black/5 dark:ring-white/10",
        pickPalette(name),
        sizeClass,
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
