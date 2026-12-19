"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Megaphone,
  ShieldAlert,
  UserPlus,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import {
  fmtRelative,
  STATUS_LABELS,
  type AdminOverviewData,
  type AdminSection,
} from "./types";
import { Pill, statusTone, ToggleSwitch } from "./ui";

export function OverviewSection({
  onNavigate,
  onMaintenanceChange,
}: {
  onNavigate: (s: AdminSection) => void;
  onMaintenanceChange: (enabled: boolean) => void;
}) {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch<AdminOverviewData>("/admin/overview");
    setData(res);
    onMaintenanceChange(Boolean(res.settings.maintenance_mode.enabled));
  }, [onMaintenanceChange]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleQuick(key: "maintenance_mode" | "public_signups" | "announcement_banner", enabled: boolean) {
    setBusyKey(key);
    try {
      await apiFetch(`/admin/settings/${key}`, { method: "PATCH", body: { enabled } });
      await load();
    } finally {
      setBusyKey(null);
    }
  }

  if (!data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card h-28 animate-pulse bg-surface-subtle/60" />
        ))}
      </div>
    );
  }

  const { kpis, settings } = data;
  const maxVal = Math.max(2, ...data.series_14d.flatMap((d) => [d.tasks_created, d.tasks_completed, d.users_joined]));

  return (
    <div className="space-y-6">
      {/* Primary KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-foreground-muted">
            <span>Users</span>
            <Users className="size-4 text-foreground-subtle" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular text-2xl font-semibold text-foreground">{kpis.total_users}</span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400">+{kpis.new_users_7d} this week</span>
          </div>
          <div className="mt-1.5 text-xs text-foreground-subtle">
            {kpis.active_users} active · {kpis.suspended_users} suspended · {kpis.oauth_users} OAuth
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-foreground-muted">
            <span>Groups &amp; Workspaces</span>
            <FolderKanban className="size-4 text-foreground-subtle" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular text-2xl font-semibold text-foreground">{kpis.active_groups}</span>
            <span className="text-xs text-foreground-subtle">of {kpis.total_groups} total</span>
          </div>
          <div className="mt-1.5 text-xs text-foreground-subtle">
            {kpis.archived_groups} archived · {kpis.pending_invitations} pending invites
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-foreground-muted">
            <span>Task Completion</span>
            <CheckCircle2 className="size-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular text-2xl font-semibold text-foreground">{kpis.completion_rate}%</span>
            <span className="text-xs text-foreground-subtle">
              {kpis.completed_tasks}/{kpis.total_tasks} done
            </span>
          </div>
          <div className="mt-1.5 text-xs">
            {kpis.overdue_tasks > 0 ? (
              <span className="font-medium text-rose-600 dark:text-rose-400">
                {kpis.overdue_tasks} overdue · {kpis.in_progress_tasks} active
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400">
                No overdue tasks · {kpis.in_progress_tasks} active
              </span>
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-foreground-muted">
            <span>Security &amp; Sessions</span>
            <ShieldAlert className={`size-4 ${kpis.auth_denials_24h > 0 ? "text-amber-500" : "text-emerald-500"}`} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular text-2xl font-semibold text-foreground">{kpis.auth_denials_24h}</span>
            <span className="text-xs text-foreground-subtle">blocked (24h)</span>
          </div>
          <div className="mt-1.5 text-xs text-foreground-subtle">
            {kpis.active_sessions} active tokens · {kpis.total_comments} comments · {kpis.total_subtasks} subtasks
          </div>
        </div>
      </div>

      {/* Chart + Quick Controls */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">14-Day Platform Activity</h2>
              <p className="text-xs text-foreground-subtle">
                Live MySQL counts: tasks created, completed, and new user signups
              </p>
            </div>
            <button type="button" onClick={() => onNavigate("tasks")} className="btn btn-ghost btn-sm text-xs">
              Manage tasks <ArrowRight className="size-3.5" />
            </button>
          </div>

          <div className="mt-4 flex h-48 items-end gap-1.5 pt-6">
            {data.series_14d.map((d, i) => {
              const cPct = Math.round((d.tasks_created / maxVal) * 100);
              const donePct = Math.round((d.tasks_completed / maxVal) * 100);
              const uPct = Math.round((d.users_joined / maxVal) * 100);
              const hovered = hoverIdx === i;
              return (
                <div
                  key={d.date}
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                  className="relative flex h-full flex-1 flex-col items-center justify-end"
                >
                  {hovered && (
                    <div className="card pointer-events-none absolute -top-2 z-10 whitespace-nowrap px-2.5 py-1.5 text-[11px] shadow-popover">
                      <div className="font-semibold text-foreground">{d.label}</div>
                      <div className="text-sky-600 dark:text-sky-400">Created: {d.tasks_created}</div>
                      <div className="text-emerald-600 dark:text-emerald-400">Done: {d.tasks_completed}</div>
                      <div className="text-amber-600 dark:text-amber-400">Users: {d.users_joined}</div>
                    </div>
                  )}
                  <div className="flex h-36 w-full items-end justify-center gap-0.5">
                    <div
                      style={{ height: `${Math.max(d.tasks_created > 0 ? 10 : 3, cPct)}%` }}
                      className="w-1.5 rounded-t bg-sky-500/80"
                    />
                    <div
                      style={{ height: `${Math.max(d.tasks_completed > 0 ? 10 : 3, donePct)}%` }}
                      className="w-1.5 rounded-t bg-emerald-500/80"
                    />
                    <div
                      style={{ height: `${Math.max(d.users_joined > 0 ? 10 : 3, uPct)}%` }}
                      className="w-1.5 rounded-t bg-amber-500/80"
                    />
                  </div>
                  <span className="mt-2 text-[10px] text-foreground-subtle">
                    {i % 2 === 0 ? d.label.split(" ")[1] : ""}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-end gap-4 text-[11px] text-foreground-muted">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-sky-500" />Created</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-emerald-500" />Completed</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-amber-500" />Users joined</span>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-foreground">Quick Live Controls</h2>
          <p className="text-xs text-foreground-subtle">Updates apply immediately across Organizer</p>
          <div className="mt-4 divide-y">
            <div className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 size-4 text-amber-500" />
                <div>
                  <div className="text-xs font-semibold text-foreground">Maintenance Mode</div>
                  <div className="text-[11px] text-foreground-subtle">Pause non-admin API &amp; workspace</div>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.maintenance_mode.enabled}
                disabled={busyKey === "maintenance_mode"}
                onChange={(v) => toggleQuick("maintenance_mode", v)}
                label="Toggle maintenance mode"
              />
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-start gap-2.5">
                <UserPlus className="mt-0.5 size-4 text-sky-500" />
                <div>
                  <div className="text-xs font-semibold text-foreground">Public Signups</div>
                  <div className="text-[11px] text-foreground-subtle">Allow new registrations &amp; OAuth joins</div>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.public_signups.enabled}
                disabled={busyKey === "public_signups"}
                onChange={(v) => toggleQuick("public_signups", v)}
                label="Toggle public signups"
              />
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-start gap-2.5">
                <Megaphone className="mt-0.5 size-4 text-violet-500" />
                <div>
                  <div className="text-xs font-semibold text-foreground">Announcement Banner</div>
                  <div className="text-[11px] text-foreground-subtle">Show top banner inside user app</div>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.announcement_banner.enabled}
                disabled={busyKey === "announcement_banner"}
                onChange={(v) => toggleQuick("announcement_banner", v)}
                label="Toggle announcement banner"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("controls")}
            className="btn btn-secondary btn-sm mt-3 w-full justify-center"
          >
            All Controls &amp; Feature Flags <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Status breakdown + Top groups + Audit */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card space-y-5 p-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Tasks by Status</h2>
            <div className="mt-3 space-y-2.5">
              {(["backlog", "todo", "in_progress", "in_review", "done"] as const).map((st) => {
                const cnt = data.status_breakdown[st] ?? 0;
                const pct = kpis.total_tasks > 0 ? Math.round((cnt / kpis.total_tasks) * 100) : 0;
                const barColors: Record<string, string> = {
                  backlog: "bg-zinc-400",
                  todo: "bg-amber-500",
                  in_progress: "bg-sky-500",
                  in_review: "bg-violet-500",
                  done: "bg-emerald-500",
                };
                return (
                  <div key={st}>
                    <div className="flex justify-between text-xs">
                      <span className="text-foreground-muted">{STATUS_LABELS[st]}</span>
                      <span className="tabular font-medium text-foreground">{cnt} ({pct}%)</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                      <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${barColors[st]}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground-subtle">Top Workspaces</h3>
            <div className="mt-2.5 space-y-2">
              {data.top_groups.length === 0 ? (
                <p className="text-xs text-foreground-subtle">No groups yet.</p>
              ) : (
                data.top_groups.map((g) => (
                  <div key={g.id} className="flex items-center justify-between text-xs">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: g.color }} />
                      <span className="truncate font-medium text-foreground">{g.name}</span>
                    </span>
                    <span className="tabular shrink-0 text-foreground-subtle">
                      {g.tasks_count} tasks · {g.members_count}m
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Recent Audit &amp; Security Events</h2>
              <p className="text-xs text-foreground-subtle">Every admin mutation and blocked login attempt</p>
            </div>
            <button type="button" onClick={() => onNavigate("audit")} className="btn btn-ghost btn-sm text-xs">
              View full log <ArrowRight className="size-3.5" />
            </button>
          </div>

          <div className="mt-4 divide-y">
            {data.recent_audit.length === 0 ? (
              <p className="py-8 text-center text-xs text-foreground-subtle">No audit events recorded yet.</p>
            ) : (
              data.recent_audit.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <Pill tone={statusTone(entry.severity)}>{entry.action}</Pill>
                    <span className="truncate font-medium text-foreground">{entry.actor_email}</span>
                    {entry.target_id && (
                      <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-foreground-subtle">
                        {entry.target_id}
                      </code>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-foreground-subtle">
                    {fmtRelative(entry.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
