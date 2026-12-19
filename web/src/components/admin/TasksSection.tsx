"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  KanbanSquare,
  LayoutList,
  Search,
  Trash2,
} from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import { PRIORITY_LABELS, STATUS_LABELS } from "./types";
import { AdminDrawer, Pill, priorityTone, statusTone } from "./ui";

const STATUSES = ["backlog", "todo", "in_progress", "in_review", "done"] as const;
const PRIORITIES = ["urgent", "high", "medium", "low"] as const;

interface AdminTaskRow {
  id: number;
  code: string;
  name: string;
  description: string;
  status: string;
  priority: string;
  due_date: string | null;
  group_id: number | null;
  group_name: string | null;
  group_color: string | null;
  creator_name: string | null;
  creator_email: string | null;
  assignee_name: string | null;
}

interface GroupOption {
  id: number;
  name: string;
}

export function TasksSection() {
  const [tasks, setTasks] = useState<AdminTaskRow[]>([]);
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [editing, setEditing] = useState<AdminTaskRow | null>(null);
  const [form, setForm] = useState({ name: "", description: "", status: "todo", priority: "medium", due_date: "" });
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const buildQs = useCallback(() => {
    const p = new URLSearchParams({ per_page: "100" });
    if (search.trim()) p.set("search", search.trim());
    if (statusFilter) p.set("status", statusFilter);
    if (priorityFilter) p.set("priority", priorityFilter);
    if (groupFilter) p.set("group_id", groupFilter);
    if (overdueOnly) p.set("overdue", "true");
    return p.toString();
  }, [groupFilter, overdueOnly, priorityFilter, search, statusFilter]);

  const load = useCallback(async () => {
    const res = await apiFetch<{ tasks: AdminTaskRow[] }>(`/admin/tasks?${buildQs()}`);
    setTasks(res.tasks);
    setSelected((prev) => {
      const ids = new Set(res.tasks.map((t) => t.id));
      return new Set([...prev].filter((id) => ids.has(id)));
    });
  }, [buildQs]);

  useEffect(() => {
    apiFetch<{ groups: GroupOption[] }>("/admin/groups").then((r) => setGroups(r.groups));
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 120);
    return () => clearTimeout(t);
  }, [load]);

  function openEdit(t: AdminTaskRow) {
    setEditing(t);
    setForm({
      name: t.name,
      description: t.description || "",
      status: t.status,
      priority: t.priority,
      due_date: t.due_date || "",
    });
  }

  async function saveTask(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await apiFetch(`/admin/tasks/${editing.id}`, {
      method: "PATCH",
      body: {
        name: form.name,
        description: form.description,
        status: form.status,
        priority: form.priority,
        due_date: form.due_date || null,
      },
    });
    setEditing(null);
    notify("Task updated");
    await load();
  }

  async function deleteTask(id: number) {
    if (!window.confirm("Permanently delete this task?")) return;
    await apiFetch(`/admin/tasks/${id}`, { method: "DELETE" });
    setEditing(null);
    notify("Task deleted");
    await load();
  }

  async function moveTask(t: AdminTaskRow, dir: -1 | 1) {
    const idx = STATUSES.indexOf(t.status as (typeof STATUSES)[number]);
    const next = STATUSES[idx + dir];
    if (!next) return;
    await apiFetch(`/admin/tasks/${t.id}`, { method: "PATCH", body: { status: next } });
    await load();
  }

  async function runBulk(action: "status" | "priority" | "delete", value?: string) {
    if (selected.size === 0) return;
    if (action === "delete" && !window.confirm(`Delete ${selected.size} selected task(s)?`)) return;
    await apiFetch("/admin/tasks/bulk", {
      method: "POST",
      body: { ids: Array.from(selected), action, value },
    });
    setSelected(new Set());
    notify(action === "delete" ? "Tasks deleted" : "Bulk update applied");
    await load();
  }

  const toggleAll = () => {
    if (selected.size === tasks.length && tasks.length > 0) setSelected(new Set());
    else setSelected(new Set(tasks.map((t) => t.id)));
  };

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-foreground-subtle" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="input input-sm w-48 pl-8"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="select input-sm w-32">
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="select input-sm w-32">
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
            ))}
          </select>
          <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="select input-sm w-36">
            <option value="">All groups</option>
            <option value="personal">Personal only</option>
            {groups.map((g) => (
              <option key={g.id} value={String(g.id)}>{g.name}</option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs text-foreground-muted">
            <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)} />
            Overdue
          </label>
        </div>

        <div className="flex items-center gap-2">
          {toast && <Pill tone="emerald">{toast}</Pill>}
          <div className="inline-flex rounded-lg border bg-surface-subtle p-0.5">
            <button
              type="button"
              onClick={() => setView("table")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${view === "table" ? "bg-surface text-foreground shadow-xs" : "text-foreground-muted"}`}
            >
              <LayoutList className="size-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${view === "kanban" ? "bg-surface text-foreground shadow-xs" : "text-foreground-muted"}`}
            >
              <KanbanSquare className="size-3.5" /> Kanban
            </button>
          </div>
          <a href={`/api/proxy/admin/tasks/export.csv?${buildQs()}`} className="btn btn-secondary btn-sm">
            <Download className="size-3.5" /> CSV
          </a>
        </div>
      </div>

      {view === "table" && selected.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-300 bg-brand-50 px-4 py-2.5 text-xs dark:border-brand-700/60 dark:bg-brand-950/30">
          <span className="font-semibold">{selected.size} task(s) selected</span>
          <div className="flex items-center gap-2">
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) runBulk("status", e.target.value);
                e.target.value = "";
              }}
              className="select input-sm w-36"
            >
              <option value="">Set status...</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) runBulk("priority", e.target.value);
                e.target.value = "";
              }}
              className="select input-sm w-36"
            >
              <option value="">Set priority...</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
              ))}
            </select>
            <button type="button" onClick={() => runBulk("delete")} className="btn btn-danger btn-sm">
              <Trash2 className="size-3.5" /> Delete
            </button>
          </div>
        </div>
      )}

      {view === "table" ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-surface-subtle/70 text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input type="checkbox" checked={tasks.length > 0 && selected.size === tasks.length} onChange={toggleAll} />
                  </th>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Scope</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Creator</th>
                  <th className="px-4 py-3">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-foreground-subtle">
                      No tasks match your filters.
                    </td>
                  </tr>
                ) : (
                  tasks.map((t) => (
                    <tr key={t.id} className="hover:bg-surface-subtle/40">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selected.has(t.id)}
                          onChange={() =>
                            setSelected((prev) => {
                              const next = new Set(prev);
                              if (next.has(t.id)) next.delete(t.id);
                              else next.add(t.id);
                              return next;
                            })
                          }
                        />
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => openEdit(t)} className="text-left font-medium text-foreground hover:underline">
                          <span className="mr-1.5 font-mono text-[10px] text-foreground-subtle">{t.code}</span>
                          {t.name}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-foreground-muted">
                        {t.group_name ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="size-2 rounded-full" style={{ backgroundColor: t.group_color || "#888" }} />
                            {t.group_name}
                          </span>
                        ) : (
                          "Personal"
                        )}
                      </td>
                      <td className="px-4 py-3"><Pill tone={statusTone(t.status)}>{STATUS_LABELS[t.status] ?? t.status}</Pill></td>
                      <td className="px-4 py-3"><Pill tone={priorityTone(t.priority)}>{PRIORITY_LABELS[t.priority] ?? t.priority}</Pill></td>
                      <td className="px-4 py-3 text-foreground-muted">{t.creator_name ?? t.creator_email ?? "—"}</td>
                      <td className="tabular px-4 py-3 text-foreground-subtle">{t.due_date ?? "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
          {STATUSES.map((st) => {
            const col = tasks.filter((t) => t.status === st);
            return (
              <div key={st} className="flex min-h-[340px] flex-col rounded-xl border bg-surface-subtle/50 p-2.5">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-foreground">{STATUS_LABELS[st]}</span>
                  <span className="tabular rounded-full border bg-surface px-2 py-0.5 text-[10px] font-semibold text-foreground-muted">
                    {col.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {col.map((t) => (
                    <div key={t.id} className="card p-3">
                      <button type="button" onClick={() => openEdit(t)} className="text-left text-xs font-medium text-foreground hover:underline">
                        {t.name}
                      </button>
                      <div className="mt-2 flex items-center justify-between">
                        <Pill tone={priorityTone(t.priority)}>{PRIORITY_LABELS[t.priority] ?? t.priority}</Pill>
                        <div className="flex gap-0.5">
                          <button type="button" disabled={st === "backlog"} onClick={() => moveTask(t, -1)} className="rounded p-0.5 text-foreground-subtle hover:bg-surface-subtle disabled:opacity-30">
                            <ChevronLeft className="size-3.5" />
                          </button>
                          <button type="button" disabled={st === "done"} onClick={() => moveTask(t, 1)} className="rounded p-0.5 text-foreground-subtle hover:bg-surface-subtle disabled:opacity-30">
                            <ChevronRight className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-1.5 text-[10px] text-foreground-subtle">
                        {t.code} · {t.group_name ?? "Personal"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminDrawer
        open={editing !== null}
        title="Moderate Task"
        subtitle={editing ? `${editing.code} · Created by ${editing.creator_email ?? "unknown"}` : undefined}
        onClose={() => setEditing(null)}
      >
        <form onSubmit={saveTask} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea rows={4} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="textarea" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Status</label>
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className="select">
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} className="select">
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input type="date" value={form.due_date} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} className="input" />
          </div>
          <div className="flex items-center justify-between border-t pt-4">
            {editing && (
              <button type="button" onClick={() => deleteTask(editing.id)} className="btn btn-danger-ghost btn-sm">
                <Trash2 className="size-3.5" /> Delete Task
              </button>
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditing(null)} className="btn btn-secondary btn-sm">Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm">Save Changes</button>
            </div>
          </div>
        </form>
      </AdminDrawer>
    </div>
  );
}
