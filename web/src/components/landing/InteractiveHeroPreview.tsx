"use client";

import { useState } from "react";
import {
  Calendar,
  CheckSquare,
  Columns3,
  List,
  MessageSquare,
  Users,
} from "lucide-react";
import { cn, getBadgeTextColor } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityIcon, StatusIcon } from "@/components/ui/TaskGlyphs";
import type { Locale, TaskPriority, TaskStatus } from "@/types";
import type { Dictionary } from "@/i18n";

interface DemoCard {
  id: string;
  code: string;
  titleEn: string;
  titleKa: string;
  status: Extract<TaskStatus, "todo" | "in_progress" | "done">;
  priority: Extract<TaskPriority, "urgent" | "high" | "medium">;
  assignee: string;
  tag: string;
  tagColor: string;
  subtasks: string;
  comments: number;
  dueEn: string;
  dueKa: string;
}

const initialCards: DemoCard[] = [
  {
    id: "1",
    code: "ENG-12",
    titleEn: "Implement drag-and-drop Kanban board",
    titleKa: "Drag-and-Drop კანბან დაფის დამატება",
    status: "in_progress",
    priority: "urgent",
    assignee: "Luka B.",
    tag: "Feature",
    tagColor: "#2563EB",
    subtasks: "3/4",
    comments: 5,
    dueEn: "Today",
    dueKa: "დღეს",
  },
  {
    id: "2",
    code: "ENG-14",
    titleEn: "Role-based group invitations & permissions",
    titleKa: "ჯგუფის მოწვევები და როლების უფლებები",
    status: "in_progress",
    priority: "high",
    assignee: "Nino M.",
    tag: "Access",
    tagColor: "#7C3AED",
    subtasks: "2/3",
    comments: 3,
    dueEn: "Tomorrow",
    dueKa: "ხვალ",
  },
  {
    id: "3",
    code: "DES-08",
    titleEn: "Georgian typography & light/dark surfaces",
    titleKa: "ქართული ტიპოგრაფია და თემების ბალანსი",
    status: "done",
    priority: "medium",
    assignee: "Giorgi K.",
    tag: "Design",
    tagColor: "#DB2777",
    subtasks: "4/4",
    comments: 2,
    dueEn: "Done",
    dueKa: "დასრულებული",
  },
  {
    id: "4",
    code: "ENG-19",
    titleEn: "Calendar deadline schedule & due reminders",
    titleKa: "კალენდრის ხედი და ვადების კონტროლი",
    status: "todo",
    priority: "high",
    assignee: "Ana B.",
    tag: "Schedule",
    tagColor: "#059669",
    subtasks: "0/2",
    comments: 1,
    dueEn: "22 Dec",
    dueKa: "22 დეკ",
  },
];

export function InteractiveHeroPreview({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const [tab, setTab] = useState<"board" | "list" | "team">("board");
  const [cards, setCards] = useState<DemoCard[]>(initialCards);

  function cycleStatus(id: string) {
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next: DemoCard["status"] =
          c.status === "todo"
            ? "in_progress"
            : c.status === "in_progress"
            ? "done"
            : "todo";
        return { ...c, status: next };
      })
    );
  }

  const columns: Array<{ key: DemoCard["status"]; label: string }> = [
    { key: "todo", label: dict.status.todo },
    { key: "in_progress", label: dict.status.in_progress },
    { key: "done", label: dict.status.done },
  ];

  const workspaceLabel =
    locale === "ka" ? "დეველოპმენტი" : "Core Engineering";

  return (
    <div
      id="preview"
      className="overflow-hidden rounded-2xl border bg-surface shadow-lift"
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-surface-subtle/60 px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="inline-flex h-6 items-center justify-center rounded-md px-1.5 font-mono text-[11px] font-semibold"
            style={{
              backgroundColor: "#CA8A04",
              color: getBadgeTextColor("#CA8A04"),
            }}
          >
            ENG
          </span>
          <span className="truncate text-xs font-semibold text-foreground">
            {workspaceLabel}
          </span>
          <span className="hidden md:inline text-xs text-foreground-subtle">
            · {dict.landing.previewHint}
          </span>
        </div>

        <div
          role="group"
          aria-label="Preview view mode"
          className="inline-flex items-center rounded-lg border bg-surface p-0.5 text-xs font-medium"
        >
          {(
            [
              { key: "board", label: dict.landing.previewTabs.board, icon: Columns3 },
              { key: "list", label: dict.landing.previewTabs.list, icon: List },
              { key: "team", label: dict.landing.previewTabs.team, icon: Users },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(item.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors",
                  active
                    ? "bg-foreground text-surface"
                    : "text-foreground-muted hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview Body */}
      <div className="min-h-[320px] bg-background/60 p-4 sm:p-5">
        {tab === "board" && (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {columns.map((col) => {
              const colCards = cards.filter((c) => c.status === col.key);
              return (
                <div
                  key={col.key}
                  className="rounded-xl border bg-surface-subtle/60 p-2.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between px-1 pt-0.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      <StatusIcon status={col.key} className="size-3.5" />
                      <span>{col.label}</span>
                    </div>
                    <span className="tabular text-[11px] font-medium text-foreground-subtle">
                      {colCards.length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {colCards.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => cycleStatus(card.id)}
                        title={dict.landing.previewHint}
                        className="group w-full rounded-lg border bg-surface p-3 text-left shadow-xs transition-colors hover:border-border-strong"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] text-foreground-subtle">
                              {card.code}
                            </span>
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                              style={{
                                backgroundColor: `${card.tagColor}18`,
                                color: card.tagColor,
                              }}
                            >
                              {card.tag}
                            </span>
                          </div>
                          <PriorityIcon priority={card.priority} className="size-3.5" />
                        </div>

                        <p
                          className={cn(
                            "mb-2.5 text-[13px] font-medium leading-snug text-foreground",
                            card.status === "done" &&
                              "line-through text-foreground-muted"
                          )}
                        >
                          {locale === "ka" ? card.titleKa : card.titleEn}
                        </p>

                        <div className="flex items-center justify-between text-[11px] text-foreground-muted">
                          <div className="flex items-center gap-2.5 tabular">
                            <span className="inline-flex items-center gap-1">
                              <CheckSquare className="size-3" />
                              {card.subtasks}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="size-3" />
                              {card.comments}
                            </span>
                          </div>
                          <Avatar name={card.assignee} size="xs" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "list" && (
          <div className="overflow-hidden rounded-xl border bg-surface">
            <div className="divide-y">
              {cards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => cycleStatus(card.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <StatusIcon status={card.status} />
                    <span className="shrink-0 font-mono text-xs text-foreground-subtle">
                      {card.code}
                    </span>
                    <span
                      className={cn(
                        "truncate text-sm font-medium text-foreground",
                        card.status === "done" &&
                          "line-through text-foreground-muted"
                      )}
                    >
                      {locale === "ka" ? card.titleKa : card.titleEn}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-foreground-muted">
                    <span className="hidden sm:inline-flex items-center gap-1.5">
                      <PriorityIcon priority={card.priority} className="size-3.5" />
                      <span>{dict.priority[card.priority]}</span>
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 tabular">
                      <Calendar className="size-3.5" />
                      {locale === "ka" ? card.dueKa : card.dueEn}
                    </span>
                    <Avatar name={card.assignee} size="xs" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "team" && (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {[
              {
                name: locale === "ka" ? "დეველოპმენტი" : "Core Engineering",
                key: "ENG",
                color: "#CA8A04",
                members: 6,
                progress: 74,
                role: dict.roles.owner,
              },
              {
                name: locale === "ka" ? "პროდუქტის დიზაინი" : "Product Design",
                key: "DES",
                color: "#7C3AED",
                members: 4,
                progress: 88,
                role: dict.roles.admin,
              },
              {
                name: locale === "ka" ? "ოპერაციები" : "Operations",
                key: "OPS",
                color: "#059669",
                members: 5,
                progress: 52,
                role: dict.roles.member,
              },
            ].map((grp) => (
              <div
                key={grp.key}
                className="space-y-3 rounded-xl border bg-surface p-4 text-left"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex size-9 items-center justify-center rounded-lg font-mono text-xs font-semibold"
                    style={{
                      backgroundColor: grp.color,
                      color: getBadgeTextColor(grp.color),
                    }}
                  >
                    {grp.key}
                  </span>
                  <span className="rounded-md border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-foreground-muted">
                    {grp.role}
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">
                    {grp.name}
                  </h4>
                  <p className="mt-0.5 text-xs text-foreground-muted tabular">
                    {grp.members} {dict.groups.membersCount}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-foreground-muted">
                    <span>{dict.dashboard.completionRate}</span>
                    <span className="tabular font-semibold text-foreground">
                      {grp.progress}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${grp.progress}%`,
                        backgroundColor: grp.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
