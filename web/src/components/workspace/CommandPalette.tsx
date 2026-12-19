"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckSquare,
  FolderPlus,
  Globe2,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useBodyScrollLock } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import type { GroupSummary, Locale } from "@/types";
import type { Dictionary } from "@/i18n";

export function CommandPalette({
  open,
  onClose,
  locale,
  dict,
  groups,
  onNewTask,
  onNewGroup,
}: {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  dict: Dictionary;
  groups: GroupSummary[];
  onNewTask: () => void;
  onNewGroup: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useBodyScrollLock(open);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const actions = useMemo(
    () => [
      {
        id: "new-task",
        label: dict.command.createTask,
        icon: Plus,
        run: () => {
          onClose();
          onNewTask();
        },
      },
      {
        id: "new-group",
        label: dict.command.createGroup,
        icon: FolderPlus,
        run: () => {
          onClose();
          onNewGroup();
        },
      },
      {
        id: "dashboard",
        label: dict.command.goDashboard,
        icon: LayoutDashboard,
        run: () => {
          onClose();
          router.push(`/${locale}/app`);
        },
      },
      {
        id: "tasks",
        label: dict.command.goTasks,
        icon: CheckSquare,
        run: () => {
          onClose();
          router.push(`/${locale}/app/tasks`);
        },
      },
      {
        id: "groups",
        label: dict.command.goGroups,
        icon: Users,
        run: () => {
          onClose();
          router.push(`/${locale}/app/groups`);
        },
      },
      {
        id: "settings",
        label: dict.command.goSettings,
        icon: Settings,
        run: () => {
          onClose();
          router.push(`/${locale}/app/settings`);
        },
      },
      {
        id: "theme",
        label: dict.command.toggleTheme,
        icon: Moon,
        run: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: "lang",
        label: dict.command.switchLang,
        icon: Globe2,
        run: () => {
          const nextLocale: Locale = locale === "en" ? "ka" : "en";
          document.cookie = `organizer_locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
          const parts = pathname.split("/");
          parts[1] = nextLocale;
          onClose();
          router.push(parts.join("/"));
        },
      },
    ],
    [dict, locale, pathname, router, toggleTheme, onClose, onNewTask, onNewGroup]
  );

  const q = query.trim().toLowerCase();
  const filteredActions = useMemo(
    () => actions.filter((a) => a.label.toLowerCase().includes(q)),
    [actions, q]
  );
  const filteredGroups = useMemo(
    () =>
      groups.filter(
        (g) =>
          g.name.toLowerCase().includes(q) || g.key.toLowerCase().includes(q)
      ),
    [groups, q]
  );

  const allEntries = useMemo(
    () => [
      ...filteredActions.map((a) => ({
        key: `act-${a.id}`,
        run: a.run,
      })),
      ...filteredGroups.map((g) => ({
        key: `grp-${g.id}`,
        run: () => {
          onClose();
          router.push(`/${locale}/app/groups/${g.slug}`);
        },
      })),
    ],
    [filteredActions, filteredGroups, locale, onClose, router]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [q]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowDown" && allEntries.length > 0) {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % allEntries.length);
      } else if (e.key === "ArrowUp" && allEntries.length > 0) {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + allEntries.length) % allEntries.length);
      } else if (e.key === "Enter" && allEntries.length > 0) {
        e.preventDefault();
        allEntries[activeIndex]?.run();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, allEntries, activeIndex]);

  if (!open) return null;

  const activeEntry = allEntries[activeIndex];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-zinc-950/40 p-4 pt-[10vh] backdrop-blur-[2px] animate-fade-in dark:bg-black/60"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={dict.command.placeholder}
        className="w-full max-w-lg overflow-hidden rounded-2xl border bg-surface-elevated shadow-popover animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b px-4 py-3">
          <Search className="size-4 shrink-0 text-foreground-subtle" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.command.placeholder}
            aria-autocomplete="list"
            aria-controls="command-listbox"
            aria-activedescendant={activeEntry ? `cmd-${activeEntry.key}` : undefined}
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-foreground-subtle focus-visible:ring-0"
          />
          <button
            type="button"
            onClick={onClose}
            className="kbd cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div
          id="command-listbox"
          role="listbox"
          className="max-h-[420px] space-y-3 overflow-y-auto p-2"
        >
          {filteredActions.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                {dict.command.quickActions}
              </p>
              <div className="space-y-0.5">
                {filteredActions.map((act, idx) => {
                  const Icon = act.icon;
                  const selected = activeIndex === idx;
                  return (
                    <button
                      key={act.id}
                      id={`cmd-act-${act.id}`}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={act.run}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                        selected
                          ? "bg-surface-subtle font-medium text-foreground"
                          : "text-foreground-muted hover:text-foreground"
                      )}
                    >
                      <Icon className="size-4 shrink-0 text-foreground-subtle" />
                      <span>{act.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredGroups.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
                {dict.command.groupsHeading}
              </p>
              <div className="space-y-0.5">
                {filteredGroups.map((g, gIdx) => {
                  const idx = filteredActions.length + gIdx;
                  const selected = activeIndex === idx;
                  return (
                    <button
                      key={g.id}
                      id={`cmd-grp-${g.id}`}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onClose();
                        router.push(`/${locale}/app/groups/${g.slug}`);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                        selected
                          ? "bg-surface-subtle font-medium text-foreground"
                          : "text-foreground-muted hover:text-foreground"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: g.color }}
                        />
                        <span className="truncate font-medium text-foreground">
                          {g.name}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-foreground-subtle">
                        {g.key}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {allEntries.length === 0 && (
            <p className="py-8 text-center text-xs text-foreground-muted">
              {dict.command.noResults}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-surface-subtle/50 px-4 py-2 text-[11px] text-foreground-subtle">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="kbd">↑↓</span>
              <span>{dict.command.navigateHint}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="kbd">↵</span>
              <span>{dict.command.selectHint}</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <span className="kbd">Esc</span>
            <span>{dict.command.closeHint}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
