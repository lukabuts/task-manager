"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { apiFetch } from "@/lib/client-api";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  className,
  persist = false,
}: {
  className?: string;
  persist?: boolean;
}) {
  const { toggleTheme } = useTheme();

  function handleClick() {
    const next = toggleTheme();
    if (persist) {
      apiFetch("/profile", {
        method: "PATCH",
        body: { theme: next },
      }).catch(() => {});
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Toggle theme"
      className={cn("btn btn-secondary btn-icon btn-sm", className)}
    >
      <Sun className="hidden size-4 dark:block" />
      <Moon className="block size-4 dark:hidden" />
    </button>
  );
}
