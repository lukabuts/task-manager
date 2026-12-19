"use client";

import { useCallback, useEffect, useState } from "react";
import { Archive, Pencil, RotateCcw, Search, Trash2, Users } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import { fmtRelative } from "./types";
import { AdminModal, Pill } from "./ui";

interface AdminGroupRow {
  id: number;
  name: string;
  slug: string;
  key: string;
  description: string | null;
  color: string;
  is_archived: boolean;
  owner_name: string | null;
  owner_email: string | null;
  members_count: number;
  tasks_count: number;
  done_tasks_count: number;
  pending_invitations_count: number;
  updated_at: string | null;
}

export function GroupsSection() {
  const [groups, setGroups] = useState<AdminGroupRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editing, setEditing] = useState<AdminGroupRow | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });

  const load = useCallback(async () => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("search", search.trim());
    if (statusFilter) p.set("status", statusFilter);
    const res = await apiFetch<{ groups: AdminGroupRow[] }>(`/admin/groups${p.toString() ? `?${p.toString()}` : ""}`);
    setGroups(res.groups);
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(load, 120);
    return () => clearTimeout(t);
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await apiFetch(`/admin/groups/${editing.id}`, {
      method: "PATCH",
      body: { name: form.name, description: form.description },
    });
    setEditing(null);
    await load();
  }

  async function toggleArchive(g: AdminGroupRow) {
    await apiFetch(`/admin/groups/${g.id}`, {
      method: "PATCH",
      body: { is_archived: !g.is_archived },
    });
    await load();
  }

  async function remove(g: AdminGroupRow) {
    if (!window.confirm(`Delete "${g.name}" and all ${g.tasks_count} tasks inside it?`)) return;
    await apiFetch(`/admin/groups/${g.id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-foreground-subtle" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search groups or key..." className="input input-sm w-56 pl-8" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="select input-sm w-32">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <span className="tabular text-xs text-foreground-subtle">{groups.length} groups</span>
      </div>

      {groups.length === 0 ? (
        <div className="card p-12 text-center text-sm text-foreground-subtle">No groups found.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => {
            const pct = g.tasks_count > 0 ? Math.round((g.done_tasks_count / g.tasks_count) * 100) : 0;
            return (
              <div key={g.id} className="card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-8 items-center rounded-md px-2 font-mono text-[11px] font-semibold text-white" style={{ backgroundColor: g.color || "#3f3f46" }}>
                        {g.key}
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">{g.name}</h3>
                        <p className="text-[11px] text-foreground-subtle">Owner: {g.owner_name ?? g.owner_email ?? "—"}</p>
                      </div>
                    </div>
                    <Pill tone={g.is_archived ? "amber" : "emerald"}>{g.is_archived ? "Archived" : "Active"}</Pill>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs text-foreground-muted">
                    {g.description || "No description."}
                  </p>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-foreground-subtle">Completion</span>
                      <span className="tabular font-medium text-foreground">
                        {g.done_tasks_count}/{g.tasks_count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                      <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-emerald-500" />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-4 text-[11px] text-foreground-muted">
                    <span className="flex items-center gap-1"><Users className="size-3.5" /> {g.members_count} members</span>
                    <span>{g.pending_invitations_count} pending invites</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t pt-3 text-[11px] text-foreground-subtle">
                  <span>Updated {fmtRelative(g.updated_at)}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" title="Edit group" onClick={() => { setEditing(g); setForm({ name: g.name, description: g.description || "" }); }} className="rounded p-1 hover:bg-surface-subtle hover:text-foreground">
                      <Pencil className="size-3.5" />
                    </button>
                    <button type="button" title={g.is_archived ? "Restore" : "Archive"} onClick={() => toggleArchive(g)} className="rounded p-1 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40">
                      {g.is_archived ? <RotateCcw className="size-3.5" /> : <Archive className="size-3.5" />}
                    </button>
                    <button type="button" title="Delete group" onClick={() => remove(g)} className="rounded p-1 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminModal open={editing !== null} title="Edit Group" onClose={() => setEditing(null)}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className="textarea" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="btn btn-secondary btn-sm">Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm">Save</button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
