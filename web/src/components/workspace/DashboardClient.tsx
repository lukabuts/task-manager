"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  Check,
  FolderKanban,
  Mail,
  Plus,
  X,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import {
  cn,
  formatActivityMessage,
  formatDisplayDate,
  formatDueDate,
  formatFullDate,
  getBadgeTextColor,
  STATUS_COLORS,
  TASK_STATUSES,
} from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { useToast } from "@/components/ui/Toast";
import { PriorityIcon, StatusIcon } from "@/components/ui/TaskGlyphs";
import { TaskDetailDrawer } from "@/components/tasks/TaskDetailDrawer";
import { CreateGroupModal } from "@/components/groups/CreateGroupModal";
import { CreateTaskModal } from "@/components/tasks/CreateTaskModal";
import type { DashboardPayload, Locale, Task } from "@/types";
import type { Dictionary } from "@/i18n";

export function DashboardClient({
  data,
  quote,
  locale,
  dict,
}: {
  data: DashboardPayload;
  quote: { quote: string; author: string; authorLink: string };
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [invitations, setInvitations] = useState(data.pending_invitations);
  const [assigned, setAssigned] = useState(data.assigned_to_me);
  const [overdueTasks, setOverdueTasks] = useState(data.overdue_tasks);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [busyInvite, setBusyInvite] = useState<string | null>(null);

  useEffect(() => {
    setInvitations(data.pending_invitations);
    setAssigned(data.assigned_to_me);
    setOverdueTasks(data.overdue_tasks);
  }, [data]);

  async function respondInvite(token: string, action: "accept" | "decline") {
    setBusyInvite(token);
    try {
      await apiFetch(`/invitations/${token}/${action}`, { method: "POST" });
      setInvitations((prev) => prev.filter((i) => i.token !== token));
      toast(action === "accept" ? dict.dashboard.accept : dict.dashboard.decline);
      router.refresh();
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.errorGeneric,
        "error"
      );
    } finally {
      setBusyInvite(null);
    }
  }

  const firstName = data.user.name.split(" ")[0];
  const { stats } = data;
  const displayDate = formatDisplayDate(new Date(), locale);

  const kpis = [
    {
      label: dict.dashboard.totalTasks,
      value: stats.total,
      dot: "bg-zinc-400",
    },
    {
      label: dict.dashboard.inProgress,
      value: stats.in_progress,
      dot: "bg-amber-500",
    },
    {
      label: dict.dashboard.completed,
      value: stats.completed,
      dot: "bg-emerald-500",
    },
    {
      label: dict.dashboard.overdue,
      value: stats.overdue,
      dot: stats.overdue > 0 ? "bg-rose-500" : "bg-zinc-300 dark:bg-zinc-700",
      highlight: stats.overdue > 0,
    },
  ];

  const selectedGroupRole = selectedTask?.group_id
    ? data.groups.find((g) => g.id === selectedTask.group_id)?.my_role
    : undefined;
  const canEditSelected = selectedGroupRole !== "viewer";

  const statusTotal = Math.max(
    1,
    TASK_STATUSES.reduce(
      (sum, st) => sum + (data.status_breakdown[st] ?? 0),
      0
    )
  );

  function renderTaskRow(task: Task) {
    const due = formatDueDate(task.due_date, locale, {
      today: dict.tasks.today,
      tomorrow: dict.tasks.tomorrow,
    });
    return (
      <button
        key={task.id}
        type="button"
        onClick={() => setSelectedTask(task)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle/60"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <StatusIcon status={task.status} className="size-4" />
          <span className="shrink-0 font-mono text-[11px] text-foreground-subtle">
            {task.code}
          </span>
          <span className="truncate text-sm font-medium text-foreground">
            {task.name}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          {due && (
            <span
              className={cn(
                "hidden sm:inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] tabular",
                due.isOverdue && task.status !== "done"
                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 font-medium"
                  : "text-foreground-muted"
              )}
            >
              <Calendar className="size-3" />
              {due.text}
            </span>
          )}
          <PriorityIcon priority={task.priority} className="size-4" />
        </div>
      </button>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {displayDate && (
            <p className="text-xs font-medium capitalize text-foreground-subtle">
              {displayDate}
            </p>
          )}
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {dict.dashboard.greeting}, {firstName}
          </h1>
          <p className="mt-1 text-xs text-foreground-muted sm:text-sm">
            {dict.dashboard.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreateGroupOpen(true)}
            className="btn btn-secondary btn-sm"
          >
            <Plus className="size-3.5" />
            {dict.dashboard.createFirstGroup}
          </button>
          <button
            type="button"
            onClick={() => setCreateTaskOpen(true)}
            className="btn btn-primary btn-sm"
          >
            <Plus className="size-3.5" />
            {dict.dashboard.createFirstTask}
          </button>
        </div>
      </div>

      {/* Pending Group Invitations */}
      {invitations.length > 0 && (
        <div className="card border-brand-400/60 bg-brand-50/50 p-4 space-y-3 dark:bg-brand-950/20">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Mail className="size-4 text-brand-700 dark:text-brand-400" />
            <span>
              {dict.dashboard.pendingInvitesTitle} ({invitations.length})
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 rounded-lg border bg-surface p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {inv.group?.name}
                  </p>
                  <p className="truncate text-xs text-foreground-muted">
                    {inv.inviter?.name} · {dict.roles[inv.role]}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyInvite === inv.token}
                    onClick={() => respondInvite(inv.token, "decline")}
                    className="btn btn-secondary btn-icon btn-sm hover:text-rose-600"
                    title={dict.dashboard.decline}
                    aria-label={dict.dashboard.decline}
                  >
                    <X className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busyInvite === inv.token}
                    onClick={() => respondInvite(inv.token, "accept")}
                    className="btn btn-primary btn-sm"
                  >
                    <Check className="size-3.5" />
                    {dict.dashboard.accept}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={`/${locale}/app/tasks`}
            className="card p-4 transition-colors hover:border-border-strong sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground-muted">
                {kpi.label}
              </span>
              <span className={cn("size-2 rounded-full", kpi.dot)} />
            </div>
            <p
              className={cn(
                "tabular mt-2 text-2xl font-semibold tracking-tight sm:text-3xl",
                kpi.highlight
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-foreground"
              )}
            >
              {kpi.value}
            </p>
          </Link>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_340px]">
        {/* Left Column */}
        <div className="space-y-5">
          {/* Overdue Tasks (if any) */}
          {overdueTasks.length > 0 && (
            <section className="card overflow-hidden border-rose-200 dark:border-rose-900/60">
              <div className="flex items-center justify-between border-b bg-rose-50/60 px-4 py-3 dark:bg-rose-950/25">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="size-4 text-rose-600 dark:text-rose-400" />
                  <h2 className="text-sm font-semibold text-foreground">
                    {dict.dashboard.overdueSection}
                  </h2>
                  <span className="tabular rounded-md bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/80 dark:text-rose-300">
                    {overdueTasks.length}
                  </span>
                </div>
                <Link
                  href={`/${locale}/app/tasks`}
                  className="text-xs font-medium text-foreground-muted hover:text-foreground"
                >
                  {dict.dashboard.viewAll}
                </Link>
              </div>
              <div className="divide-y">
                {overdueTasks.map((task) => renderTaskRow(task))}
              </div>
            </section>
          )}

          {/* Assigned to Me */}
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="text-sm font-semibold text-foreground">
                {dict.dashboard.assignedToMe}
              </h2>
              <Link
                href={`/${locale}/app/tasks`}
                className="text-xs font-medium text-foreground-muted hover:text-foreground"
              >
                {dict.dashboard.viewAll}
              </Link>
            </div>

            {assigned.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-foreground-muted">
                {dict.dashboard.noAssigned}
              </div>
            ) : (
              <div className="divide-y">
                {assigned.map((task) => renderTaskRow(task))}
              </div>
            )}
          </section>

          {/* Your Groups */}
          <section className="card p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                {dict.dashboard.yourGroups}
              </h2>
              <Link
                href={`/${locale}/app/groups`}
                className="text-xs font-medium text-foreground-muted hover:text-foreground"
              >
                {dict.dashboard.viewAll}
              </Link>
            </div>

            {data.groups.length === 0 ? (
              <div className="space-y-3 rounded-xl border border-dashed p-8 text-center">
                <FolderKanban className="mx-auto size-7 text-foreground-subtle" />
                <p className="text-xs text-foreground-muted">
                  {dict.dashboard.noGroups}
                </p>
                <button
                  type="button"
                  onClick={() => setCreateGroupOpen(true)}
                  className="btn btn-primary btn-sm"
                >
                  <Plus className="size-3.5" />
                  {dict.dashboard.createFirstGroup}
                </button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.groups.map((grp) => {
                  const total = grp.tasks_count || 0;
                  const done = grp.done_tasks_count || 0;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                  return (
                    <Link
                      key={grp.id}
                      href={`/${locale}/app/groups/${grp.slug}`}
                      className="group space-y-3 rounded-xl border bg-background/50 p-4 transition-colors hover:border-border-strong hover:bg-surface"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-semibold"
                            style={{
                              backgroundColor: grp.color,
                              color: getBadgeTextColor(grp.color),
                            }}
                          >
                            {grp.key}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {grp.name}
                            </p>
                            <p className="tabular text-[11px] text-foreground-muted">
                              {grp.members_count ?? 1}{" "}
                              {locale === "en" && (grp.members_count ?? 1) === 1
                                ? "member"
                                : dict.dashboard.membersLabel}{" "}
                              · {grp.open_tasks_count ?? 0}{" "}
                              {dict.dashboard.openLabel}
                            </p>
                          </div>
                        </div>
                        {grp.my_role && (
                          <span className="shrink-0 rounded-md border bg-surface px-2 py-0.5 text-[10px] font-medium text-foreground-muted">
                            {dict.roles[grp.my_role]}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] text-foreground-muted tabular">
                          <span>
                            {done}/{total} {dict.groups.doneCount}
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
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          {/* Status Breakdown */}
          <section className="card space-y-4 p-4 sm:p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                {dict.dashboard.statusBreakdown}
              </h2>
              <span className="tabular text-xl font-semibold tracking-tight text-foreground">
                {stats.completion_rate}%
              </span>
            </div>

            {/* Segmented proportion bar */}
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
              {TASK_STATUSES.map((status) => {
                const count = data.status_breakdown[status] ?? 0;
                if (count <= 0) return null;
                const widthPct = (count / statusTotal) * 100;
                return (
                  <div
                    key={status}
                    title={`${dict.status[status]}: ${count}`}
                    style={{ width: `${widthPct}%` }}
                    className={cn("h-full", STATUS_COLORS[status].bar)}
                  />
                );
              })}
            </div>

            <div className="space-y-2.5 pt-1 text-xs">
              {TASK_STATUSES.map((status) => (
                <div
                  key={status}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2 text-foreground-muted">
                    <StatusIcon status={status} className="size-3.5" />
                    <span>{dict.status[status]}</span>
                  </span>
                  <span className="tabular font-semibold text-foreground">
                    {data.status_breakdown[status] ?? 0}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Activity */}
          <section className="card space-y-4 p-4 sm:p-5">
            <h2 className="text-sm font-semibold text-foreground">
              {dict.dashboard.recentActivity}
            </h2>
            {data.recent_activity.length === 0 ? (
              <p className="text-xs text-foreground-muted">
                {dict.dashboard.noActivity}
              </p>
            ) : (
              <div className="space-y-3.5">
                {data.recent_activity.slice(0, 6).map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5 text-xs">
                    <Avatar
                      name={act.user?.name}
                      photo={act.user?.photo}
                      size="xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="leading-snug text-foreground-muted">
                        <span className="font-medium text-foreground">
                          {act.user?.name || dict.activity.system}
                        </span>{" "}
                        {formatActivityMessage(act, dict)}{" "}
                        {act.task_name && (
                          <span className="font-medium text-foreground">
                            “{act.task_name}”
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-foreground-subtle">
                        {formatFullDate(act.created_at, locale)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Daily Quote Footer */}
      <footer className="border-t pt-4 text-center text-xs text-foreground-muted">
        <span>“{quote.quote}”</span>
        {" — "}
        {quote.authorLink ? (
          <a
            href={quote.authorLink}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground hover:underline"
          >
            {quote.author}
          </a>
        ) : (
          <span className="font-medium text-foreground">{quote.author}</span>
        )}
      </footer>

      <TaskDetailDrawer
        taskId={selectedTask?.id ?? null}
        initialTask={selectedTask}
        currentUserId={data.user.id}
        canEdit={canEditSelected}
        locale={locale}
        dict={dict}
        onClose={() => setSelectedTask(null)}
        onTaskUpdated={(updated) => {
          setAssigned((prev) =>
            prev.map((t) => (t.id === updated.id ? updated : t))
          );
          setOverdueTasks((prev) =>
            prev.map((t) => (t.id === updated.id ? updated : t))
          );
          setSelectedTask(updated);
        }}
        onTaskDeleted={(id) => {
          setAssigned((prev) => prev.filter((t) => t.id !== id));
          setOverdueTasks((prev) => prev.filter((t) => t.id !== id));
          setSelectedTask(null);
        }}
      />

      <CreateGroupModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        dict={dict}
        onCreated={(g) => {
          router.push(`/${locale}/app/groups/${g.slug}`);
          router.refresh();
        }}
      />

      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        groups={data.groups}
        dict={dict}
        onCreated={() => {
          router.refresh();
        }}
      />
    </div>
  );
}
