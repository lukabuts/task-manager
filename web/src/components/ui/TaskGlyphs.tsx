import { cn } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/types";

const STATUS_STROKE: Record<TaskStatus, string> = {
  backlog: "text-zinc-400 dark:text-zinc-500",
  todo: "text-zinc-500 dark:text-zinc-400",
  in_progress: "text-amber-500",
  in_review: "text-violet-500",
  done: "text-emerald-600 dark:text-emerald-500",
};

/** Small circular glyph that communicates task status at a glance. */
export function StatusIcon({
  status,
  className,
}: {
  status: TaskStatus;
  className?: string;
}) {
  const color = STATUS_STROKE[status];
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={cn("size-4 shrink-0", color, className)}
    >
      {status === "backlog" && (
        <circle
          cx="8"
          cy="8"
          r="6.25"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="2.4 2.2"
        />
      )}
      {status === "todo" && (
        <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      )}
      {status === "in_progress" && (
        <>
          <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 4a4 4 0 0 1 0 8z" fill="currentColor" />
        </>
      )}
      {status === "in_review" && (
        <>
          <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 4a4 4 0 1 1-4 4h4z" fill="currentColor" />
        </>
      )}
      {status === "done" && (
        <>
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path
            d="m5.2 8.2 1.9 1.9 3.7-4"
            fill="none"
            stroke="white"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

/** Signal-bar style priority glyph; urgent gets a filled warning square. */
export function PriorityIcon({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  if (priority === "urgent") {
    return (
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className={cn("size-4 shrink-0 text-rose-600 dark:text-rose-500", className)}
      >
        <rect x="1.5" y="1.5" width="13" height="13" rx="3" fill="currentColor" />
        <path d="M8 4.5v4.2" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="8" cy="11.2" r="1" fill="white" />
      </svg>
    );
  }
  const level = priority === "high" ? 3 : priority === "medium" ? 2 : 1;
  const active =
    priority === "high"
      ? "fill-orange-500"
      : priority === "medium"
      ? "fill-foreground-muted"
      : "fill-foreground-subtle";
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4 shrink-0", className)}>
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={2.5 + i * 4}
          y={10 - i * 3}
          width="3"
          height={4 + i * 3}
          rx="0.8"
          className={i < level ? active : "fill-border-strong"}
        />
      ))}
    </svg>
  );
}
