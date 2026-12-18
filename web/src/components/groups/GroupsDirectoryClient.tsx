"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FolderKanban, Plus, Users } from "lucide-react";
import { getBadgeTextColor } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { CreateGroupModal } from "@/components/groups/CreateGroupModal";
import type { GroupSummary, Locale } from "@/types";
import type { Dictionary } from "@/i18n";

export function GroupsDirectoryClient({
  initialGroups,
  locale,
  dict,
}: {
  initialGroups: GroupSummary[];
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const [groups, setGroups] = useState<GroupSummary[]>(initialGroups);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    setGroups(initialGroups);
  }, [initialGroups]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {dict.groups.title}
            </h1>
            <span className="tabular rounded-md border bg-surface px-2 py-0.5 text-xs font-medium text-foreground-muted">
              {groups.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-foreground-muted sm:text-sm">
            {dict.groups.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="btn btn-primary btn-sm"
        >
          <Plus className="size-3.5" />
          {dict.groups.createBtn}
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="card space-y-4 border-dashed p-14 text-center">
          <FolderKanban className="mx-auto size-9 text-foreground-subtle" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">
              {dict.groups.emptyTitle}
            </h2>
            <p className="mx-auto max-w-md text-xs text-foreground-muted">
              {dict.groups.emptySubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn btn-primary"
          >
            <Plus className="size-4" />
            {dict.groups.createBtn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((grp) => {
            const total = grp.tasks_count || 0;
            const done = grp.done_tasks_count || 0;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <Link
                key={grp.id}
                href={`/${locale}/app/groups/${grp.slug}`}
                className="group card flex flex-col justify-between space-y-5 p-5 transition-colors hover:border-border-strong"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-semibold shadow-xs"
                        style={{
                          backgroundColor: grp.color,
                          color: getBadgeTextColor(grp.color),
                        }}
                      >
                        {grp.key}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-foreground">
                          {grp.name}
                        </h3>
                        <p className="tabular flex items-center gap-1 text-xs text-foreground-muted">
                          <Users className="size-3" />
                          {grp.members_count ?? 1}{" "}
                          {locale === "en" && (grp.members_count ?? 1) === 1
                            ? "member"
                            : dict.groups.membersCount}
                        </p>
                      </div>
                    </div>

                    {grp.my_role && (
                      <span className="shrink-0 rounded-md border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-foreground-muted">
                        {dict.roles[grp.my_role]}
                      </span>
                    )}
                  </div>

                  {grp.description && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-foreground-muted">
                      {grp.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="tabular flex justify-between text-xs text-foreground-muted">
                      <span>
                        {done}/{total}{" "}
                        {locale === "en" && total === 1
                          ? "task"
                          : dict.groups.tasksCount}
                      </span>
                      <span className="font-semibold text-foreground">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: grp.color,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex -space-x-1.5">
                      {(grp.members || []).slice(0, 5).map((m) => (
                        <Avatar
                          key={m.id}
                          name={m.name}
                          photo={m.photo}
                          size="xs"
                          className="ring-2 ring-surface"
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground-muted transition-colors group-hover:text-foreground">
                      {dict.groups.openGroup}
                      <ArrowRight className="size-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <CreateGroupModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        dict={dict}
        onCreated={(g) => {
          setGroups((prev) => [g, ...prev]);
          router.push(`/${locale}/app/groups/${g.slug}`);
          router.refresh();
        }}
      />
    </div>
  );
}
