import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isPast, isToday, isTomorrow, parseISO } from "date-fns";
import { enUS, ka } from "date-fns/locale";
import type { Dictionary } from "@/i18n";
import type { Locale, TaskActivity, TaskPriority, TaskStatus } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const TASK_STATUSES: TaskStatus[] = [
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "done",
];

export const TASK_PRIORITIES: TaskPriority[] = [
  "urgent",
  "high",
  "medium",
  "low",
];

export const STATUS_COLORS: Record<
  TaskStatus,
  { dot: string; bar: string; badge: string; ring: string }
> = {
  backlog: {
    dot: "bg-zinc-400 dark:bg-zinc-500",
    bar: "bg-zinc-400 dark:bg-zinc-600",
    badge:
      "bg-surface-subtle text-foreground-muted border-border",
    ring: "border-zinc-300 dark:border-zinc-700",
  },
  todo: {
    dot: "bg-sky-600 dark:bg-sky-400",
    bar: "bg-sky-500",
    badge:
      "bg-sky-50/80 text-sky-800 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900/60",
    ring: "border-sky-300 dark:border-sky-800",
  },
  in_progress: {
    dot: "bg-amber-500",
    bar: "bg-amber-500",
    badge:
      "bg-amber-50/90 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/60",
    ring: "border-amber-300 dark:border-amber-800",
  },
  in_review: {
    dot: "bg-violet-500",
    bar: "bg-violet-500",
    badge:
      "bg-violet-50/80 text-violet-800 border-violet-200/80 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-900/60",
    ring: "border-violet-300 dark:border-violet-800",
  },
  done: {
    dot: "bg-emerald-600 dark:bg-emerald-500",
    bar: "bg-emerald-500",
    badge:
      "bg-emerald-50/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/60",
    ring: "border-emerald-300 dark:border-emerald-800",
  },
};

export const PRIORITY_COLORS: Record<
  TaskPriority,
  { badge: string; text: string; dot: string }
> = {
  urgent: {
    badge:
      "bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900/60",
    text: "text-rose-600 dark:text-rose-400",
    dot: "bg-rose-500",
  },
  high: {
    badge:
      "bg-orange-50 text-orange-800 border-orange-200/90 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-900/60",
    text: "text-orange-600 dark:text-orange-400",
    dot: "bg-orange-500",
  },
  medium: {
    badge:
      "bg-surface-subtle text-foreground-muted border-border",
    text: "text-foreground-muted",
    dot: "bg-amber-500",
  },
  low: {
    badge:
      "bg-surface-subtle text-foreground-subtle border-border",
    text: "text-foreground-subtle",
    dot: "bg-zinc-400",
  },
};

export const GROUP_COLORS = [
  "#CA8A04",
  "#2563EB",
  "#059669",
  "#7C3AED",
  "#DB2777",
  "#DC2626",
  "#0891B2",
  "#4F46E5",
];

/** Returns #18181b or #ffffff depending on which yields stronger WCAG contrast on `hex`. */
export function getBadgeTextColor(hex: string | null | undefined): string {
  if (!hex || !hex.startsWith("#")) return "#ffffff";
  let clean = hex.slice(1).trim();
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (clean.length !== 6) return "#ffffff";
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return "#ffffff";

  const linearize = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const L =
    0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
  const contrastWhite = 1.05 / (L + 0.05);
  const contrastDark = (L + 0.05) / (0.011 + 0.05);
  return contrastDark > contrastWhite ? "#18181b" : "#ffffff";
}

export function getInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatDueDate(
  iso: string | null | undefined,
  locale: Locale,
  labels?: { today: string; tomorrow: string }
): { text: string; isOverdue: boolean; isSoon: boolean } | null {
  if (!iso) return null;
  try {
    const date = parseISO(iso);
    const dfLocale = locale === "ka" ? ka : enUS;
    if (isToday(date)) {
      return { text: labels?.today || "Today", isOverdue: false, isSoon: true };
    }
    if (isTomorrow(date)) {
      return {
        text: labels?.tomorrow || "Tomorrow",
        isOverdue: false,
        isSoon: true,
      };
    }
    const overdue = isPast(date) && !isToday(date);
    return {
      text: format(date, "d MMM", { locale: dfLocale }),
      isOverdue: overdue,
      isSoon: false,
    };
  } catch {
    return null;
  }
}

export function formatFullDate(
  iso: string | null | undefined,
  locale: Locale
): string {
  if (!iso) return "";
  try {
    const dfLocale = locale === "ka" ? ka : enUS;
    return format(parseISO(iso), "d MMM yyyy, HH:mm", { locale: dfLocale });
  } catch {
    return "";
  }
}

export function formatDisplayDate(date: Date, locale: Locale): string {
  try {
    const dfLocale = locale === "ka" ? ka : enUS;
    return format(date, "EEEE, d MMMM", { locale: dfLocale });
  } catch {
    return "";
  }
}

export function formatActivityMessage(
  act: TaskActivity,
  dict: Dictionary
): string {
  const meta = act.meta || {};
  switch (act.action) {
    case "created":
      return dict.activity.created;
    case "status_changed": {
      const to = typeof meta.to === "string" ? (meta.to as TaskStatus) : null;
      const label = to && dict.status[to] ? dict.status[to] : String(meta.to || "");
      return label ? `${dict.activity.statusChanged} ${label}` : dict.activity.statusChanged;
    }
    case "priority_changed": {
      const to = typeof meta.to === "string" ? (meta.to as TaskPriority) : null;
      const label =
        to && dict.priority[to] ? dict.priority[to] : String(meta.to || "");
      return label
        ? `${dict.activity.priorityChanged} ${label}`
        : dict.activity.priorityChanged;
    }
    case "assigned": {
      const assigneeName =
        typeof meta.assignee_name === "string" ? meta.assignee_name : "";
      return assigneeName
        ? `${dict.activity.assigned} ${assigneeName}`
        : dict.activity.unassigned;
    }
    case "commented":
      return dict.activity.commented;
    default:
      return act.action.replace(/_/g, " ");
  }
}
