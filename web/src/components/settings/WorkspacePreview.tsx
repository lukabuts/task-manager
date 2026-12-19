"use client";

import {
  CheckSquare,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Sun,
} from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { FONT_CATALOG } from "@/lib/appearance";
import { PriorityIcon, StatusIcon } from "@/components/ui/TaskGlyphs";
import type { Dictionary } from "@/i18n";
import type { ThemeMode } from "@/types";

export function WorkspacePreview({
  dict,
  onToggleMode,
}: {
  dict: Dictionary;
  onToggleMode: (next: ThemeMode) => void;
}) {
  const { appearance, resolved } = useTheme();

  const activePaletteLabel = dict.settings.palettes[appearance.palette];
  const activeFontMeta = FONT_CATALOG.find(
    (f) => f.id === appearance.font_family
  );
  const activeFontLabel = activeFontMeta?.name ?? "Inter";

  const previewTasks = [
    {
      ...dict.settings.previewTasks[0],
      status: "in_progress" as const,
      priority: "high" as const,
      done: false,
    },
    {
      ...dict.settings.previewTasks[1],
      status: "in_review" as const,
      priority: "medium" as const,
      done: false,
    },
    {
      ...dict.settings.previewTasks[2],
      status: "done" as const,
      priority: "low" as const,
      done: true,
    },
  ];

  const cardPad =
    appearance.density === "compact"
      ? "px-2.5 py-2"
      : appearance.density === "spacious"
      ? "px-3.5 py-3.5"
      : "px-3 py-2.5";

  return (
    <div className="space-y-3 rounded-2xl border bg-surface-subtle/80 p-4 shadow-card">
      {/* Stage header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">
            {dict.settings.previewTitle}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-foreground-muted">
            {dict.settings.previewSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onToggleMode(resolved === "dark" ? "light" : "dark")}
          title={dict.settings.previewModeToggle}
          aria-label={dict.settings.previewModeToggle}
          className="btn btn-secondary btn-icon btn-sm shrink-0"
        >
          {resolved === "dark" ? (
            <Sun className="size-3.5" />
          ) : (
            <Moon className="size-3.5" />
          )}
        </button>
      </div>

      {/* Miniature Organizer Workspace Frame */}
      <div className="overflow-hidden rounded-xl border bg-background shadow-lift">
        {/* Mini Window Chrome */}
        <div className="flex items-center justify-between border-b bg-surface px-3 py-2">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-border-strong" />
            <span className="size-2 rounded-full bg-border-strong" />
            <span className="size-2 rounded-full bg-border-strong" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded-md bg-brand-400/20 px-1.5 py-0.5 text-[10px] font-medium text-brand-700 dark:bg-brand-400/15 dark:text-brand-300">
              {activePaletteLabel}
            </span>
            <span className="rounded-md border bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-foreground-muted">
              {activeFontLabel}
            </span>
          </div>
        </div>

        {/* Mini Workspace Grid */}
        <div className="grid grid-cols-[118px_1fr] sm:grid-cols-[136px_1fr]">
          {/* Mini Sidebar */}
          <div className="space-y-3 border-r bg-surface p-2.5">
            <div className="flex items-center gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-400 text-[11px] font-bold text-brand-foreground shadow-xs">
                O
              </span>
              <span className="truncate text-[11px] font-semibold text-foreground">
                {dict.brand.name}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-1.5 rounded-md bg-surface-subtle px-2 py-1.5 text-[10px] font-semibold text-foreground">
                <LayoutDashboard className="size-3 shrink-0 text-brand-700 dark:text-brand-400" />
                <span className="truncate">{dict.nav.dashboard}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[10px] font-medium text-foreground-muted">
                <CheckSquare className="size-3 shrink-0 text-foreground-subtle" />
                <span className="truncate">{dict.nav.myTasks}</span>
              </div>
            </div>

            <div className="space-y-1.5 border-t pt-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="flex items-center gap-1.5 text-[10px] text-foreground-muted">
                  <span className="size-1.5 rounded-full bg-brand-400" />
                  <span>ENG</span>
                </span>
                <span className="tabular font-mono text-[10px] text-foreground-subtle">
                  4
                </span>
              </div>
              <div className="flex items-center justify-between px-1">
                <span className="flex items-center gap-1.5 text-[10px] text-foreground-muted">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  <span>DES</span>
                </span>
                <span className="tabular font-mono text-[10px] text-foreground-subtle">
                  2
                </span>
              </div>
            </div>
          </div>

          {/* Mini Main Content */}
          <div className="space-y-3 p-3">
            {/* Search & Primary CTA */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border bg-surface px-2 py-1.5 text-[10px] text-foreground-subtle">
                <Search className="size-3 shrink-0" />
                <span className="truncate">{dict.settings.previewSearch}</span>
              </div>
              <span className="btn btn-primary btn-sm shrink-0 text-[11px]">
                <Plus className="size-3" />
                <span>{dict.settings.previewNewTask}</span>
              </span>
            </div>

            {/* Sprint Progress Strip */}
            <div className="rounded-lg border bg-surface p-2.5 shadow-xs">
              <div className="mb-1.5 flex items-center justify-between text-[10px]">
                <span className="font-medium text-foreground">
                  {dict.settings.previewActiveLabel}
                </span>
                <span className="tabular font-mono font-semibold text-brand-700 dark:text-brand-400">
                  68%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                <div className="h-full w-[68%] rounded-full bg-brand-400 transition-all duration-300" />
              </div>
            </div>

            {/* Mini Task List */}
            <div className="overflow-hidden rounded-lg border bg-surface shadow-xs divide-y">
              {previewTasks.map((task) => (
                <div
                  key={task.code}
                  className={`flex items-center justify-between gap-2 ${cardPad}`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <StatusIcon
                      status={task.status}
                      className="size-3.5 shrink-0"
                    />
                    <span className="shrink-0 font-mono text-[10px] text-foreground-subtle">
                      {task.code}
                    </span>
                    <span
                      className={`truncate text-[11px] font-medium ${
                        task.done
                          ? "text-foreground-subtle line-through"
                          : "text-foreground"
                      }`}
                    >
                      {task.title}
                    </span>
                  </div>
                  <PriorityIcon
                    priority={task.priority}
                    className="size-3 shrink-0"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Token Summary Pills */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-foreground-muted">
        <span className="rounded-md border bg-surface px-2 py-0.5">
          {dict.settings.themes[resolved]}
        </span>
        <span className="rounded-md border bg-surface px-2 py-0.5">
          {dict.settings.surfaceTints[appearance.surface_tint]}
        </span>
        <span className="rounded-md border bg-surface px-2 py-0.5">
          {dict.settings.fontScales[appearance.font_scale]}
        </span>
        <span className="rounded-md border bg-surface px-2 py-0.5">
          {dict.settings.radii[appearance.radius]}
        </span>
        <span className="rounded-md border bg-surface px-2 py-0.5">
          {dict.settings.densities[appearance.density]}
        </span>
      </div>
    </div>
  );
}
