"use client";

import { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, LogOut, Search, Trash2 } from "lucide-react";
import { GitHubIcon, GoogleIcon } from "@/components/auth/OAuthButtons";
import { Avatar } from "@/components/ui/Avatar";
import { apiFetch } from "@/lib/client-api";
import { fmtRelative, STATUS_LABELS } from "./types";
import { AdminDrawer, AdminModal, Pill, statusTone } from "./ui";

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  photo: string | null;
  locale: string;
  is_admin: boolean;
  has_password: boolean;
  providers: string[];
  suspended_at: string | null;
  suspended_reason: string | null;
  tasks_count: number;
  groups_count: number;
  owned_groups_count: number;
  tokens_count: number;
  created_at: string | null;
}

interface UserDetailPayload {
  user: {
    id: number;
    name: string;
    email: string;
    photo: string | null;
    locale: string;
    is_admin: boolean;
    has_password: boolean;
    suspended_at: string | null;
    suspended_reason: string | null;
    social_accounts: Array<{ provider: string; email: string | null; connected_at: string | null }>;
    tokens_count: number;
    legal?: {
      accepted: boolean;
      terms_version: string | null;
      accepted_at: string | null;
    };
    created_at: string | null;
  };
  groups: Array<{ id: number; name: string; key: string; color: string; role: string; is_archived: boolean }>;
  recent_tasks: Array<{ id: number; code: string; name: string; status: string; priority: string; group_name: string | null; due_date: string | null }>;
}

export function UsersSection() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [authFilter, setAuthFilter] = useState("");
  const [suspendTarget, setSuspendTarget] = useState<AdminUserRow | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [detail, setDetail] = useState<UserDetailPayload | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const load = useCallback(async () => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("search", search.trim());
    if (statusFilter) p.set("status", statusFilter);
    if (authFilter) p.set("auth", authFilter);
    const res = await apiFetch<{ users: AdminUserRow[] }>(`/admin/users${p.toString() ? `?${p.toString()}` : ""}`);
    setUsers(res.users);
  }, [authFilter, search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(load, 120);
    return () => clearTimeout(t);
  }, [load]);

  async function openDetail(id: number) {
    const res = await apiFetch<UserDetailPayload>(`/admin/users/${id}`);
    setDetail(res);
  }

  async function confirmSuspend(e: React.FormEvent) {
    e.preventDefault();
    if (!suspendTarget) return;
    await apiFetch(`/admin/users/${suspendTarget.id}`, {
      method: "PATCH",
      body: { suspended: true, suspended_reason: suspendReason },
    });
    notify(`Suspended ${suspendTarget.email}`);
    setSuspendTarget(null);
    setSuspendReason("");
    await load();
    if (detail?.user.id === suspendTarget.id) openDetail(suspendTarget.id);
  }

  async function reactivate(u: AdminUserRow) {
    await apiFetch(`/admin/users/${u.id}`, { method: "PATCH", body: { suspended: false } });
    notify(`Reactivated ${u.email}`);
    await load();
    if (detail?.user.id === u.id) openDetail(u.id);
  }

  async function revokeTokens(u: AdminUserRow) {
    const res = await apiFetch<{ revoked_count: number }>(`/admin/users/${u.id}/revoke-tokens`, { method: "POST" });
    notify(`Revoked ${res.revoked_count} session token(s) for ${u.email}`);
    await load();
  }

  async function removeUser(u: AdminUserRow) {
    if (!window.confirm(`Permanently delete ${u.email}? This cannot be undone.`)) return;
    await apiFetch(`/admin/users/${u.id}`, { method: "DELETE" });
    setDetail(null);
    notify(`Deleted ${u.email}`);
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-foreground-subtle" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="input input-sm w-56 pl-8"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="select input-sm w-36">
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select value={authFilter} onChange={(e) => setAuthFilter(e.target.value)} className="select input-sm w-36">
            <option value="">All auth types</option>
            <option value="google">Google OAuth</option>
            <option value="github">GitHub OAuth</option>
            <option value="password">Password</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          {toast && <Pill tone="emerald">{toast}</Pill>}
          <span className="tabular text-xs text-foreground-subtle">{users.length} users</span>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-surface-subtle/70 text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Auth</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Usage</th>
                <th className="px-4 py-3">Sessions</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-surface-subtle/40">
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => openDetail(u.id)} className="flex items-center gap-2.5 text-left">
                      <Avatar name={u.name} photo={u.photo} size="sm" />
                      <div>
                        <div className="flex items-center gap-1.5 font-medium text-foreground hover:underline">
                          {u.name}
                          {u.is_admin && <Pill tone="brand">Admin</Pill>}
                        </div>
                        <div className="text-[11px] text-foreground-subtle">{u.email}</div>
                      </div>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {u.providers.includes("google") && <GoogleIcon className="size-3.5" />}
                      {u.providers.includes("github") && <GitHubIcon className="size-3.5" />}
                      {u.has_password && <Pill tone="neutral">Password</Pill>}
                      {u.providers.length === 0 && !u.has_password && <span className="text-foreground-subtle">—</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Pill tone={u.suspended_at ? "rose" : "emerald"}>
                      {u.suspended_at ? "Suspended" : "Active"}
                    </Pill>
                  </td>
                  <td className="tabular px-4 py-3 text-foreground-muted">
                    {u.tasks_count} tasks · {u.groups_count} groups
                  </td>
                  <td className="tabular px-4 py-3 text-foreground-muted">{u.tokens_count}</td>
                  <td className="px-4 py-3 text-foreground-subtle">{fmtRelative(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        title="Revoke all sessions"
                        onClick={() => revokeTokens(u)}
                        className="rounded p-1.5 text-foreground-subtle hover:bg-surface-subtle hover:text-foreground"
                      >
                        <LogOut className="size-3.5" />
                      </button>
                      {!u.is_admin && (
                        <>
                          {u.suspended_at ? (
                            <button
                              type="button"
                              title="Reactivate user"
                              onClick={() => reactivate(u)}
                              className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                            >
                              <CheckCircle2 className="size-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              title="Suspend user"
                              onClick={() => {
                                setSuspendTarget(u);
                                setSuspendReason("");
                              }}
                              className="rounded p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                            >
                              <Ban className="size-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Delete user"
                            onClick={() => removeUser(u)}
                            className="rounded p-1.5 text-foreground-subtle hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AdminModal
        open={suspendTarget !== null}
        title={`Suspend ${suspendTarget?.name ?? "user"}`}
        description="Revokes all active Sanctum tokens immediately and blocks sign-in."
        onClose={() => setSuspendTarget(null)}
      >
        <form onSubmit={confirmSuspend} className="space-y-4">
          <div>
            <label className="label">Reason</label>
            <textarea
              required
              rows={3}
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="e.g., Policy violation or spam activity"
              className="textarea"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSuspendTarget(null)} className="btn btn-secondary btn-sm">Cancel</button>
            <button type="submit" className="btn btn-danger btn-sm">Suspend Account</button>
          </div>
        </form>
      </AdminModal>

      <AdminDrawer
        open={detail !== null}
        title={detail?.user.name ?? ""}
        subtitle={detail?.user.email}
        onClose={() => setDetail(null)}
      >
        {detail && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap gap-2">
              {detail.user.is_admin && <Pill tone="brand">Administrator</Pill>}
              <Pill tone={detail.user.suspended_at ? "rose" : "emerald"}>
                {detail.user.suspended_at ? "Suspended" : "Active"}
              </Pill>
              <Pill tone="neutral">{detail.user.locale.toUpperCase()}</Pill>
              <Pill tone="neutral">{detail.user.tokens_count} active token(s)</Pill>
              {detail.user.legal && (
                <Pill tone={detail.user.legal.accepted ? "emerald" : "amber"}>
                  {detail.user.legal.accepted
                    ? `Legal v${detail.user.legal.terms_version ?? "1.0.0"}`
                    : "Legal pending"}
                </Pill>
              )}
            </div>

            {detail.user.legal?.accepted_at && (
              <p className="text-[11px] text-foreground-subtle">
                Legal consent accepted: {fmtRelative(detail.user.legal.accepted_at)}
              </p>
            )}

            {detail.user.suspended_reason && (
              <div className="alert-error text-xs">
                <strong>Suspension reason:</strong> {detail.user.suspended_reason}
              </div>
            )}

            <div>
              <h3 className="mb-2 font-semibold text-foreground">Linked OAuth Accounts</h3>
              {detail.user.social_accounts.length === 0 ? (
                <p className="text-foreground-subtle">None linked.</p>
              ) : (
                <div className="space-y-1.5">
                  {detail.user.social_accounts.map((s) => (
                    <div key={s.provider} className="flex items-center justify-between rounded-lg border px-3 py-2">
                      <span className="flex items-center gap-2 font-medium capitalize">
                        {s.provider === "google" ? <GoogleIcon className="size-3.5" /> : <GitHubIcon className="size-3.5" />}
                        {s.provider}
                      </span>
                      <span className="text-foreground-subtle">{s.email ?? "—"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2 font-semibold text-foreground">Groups ({detail.groups.length})</h3>
              {detail.groups.length === 0 ? (
                <p className="text-foreground-subtle">No group memberships.</p>
              ) : (
                <div className="space-y-1.5">
                  {detail.groups.map((g) => (
                    <div key={g.id} className="flex items-center justify-between rounded-lg border px-3 py-2">
                      <span className="flex items-center gap-2 font-medium">
                        <span className="size-2 rounded-full" style={{ backgroundColor: g.color }} />
                        {g.name}
                      </span>
                      <Pill tone="neutral">{g.role}</Pill>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2 font-semibold text-foreground">Recent Tasks ({detail.recent_tasks.length})</h3>
              {detail.recent_tasks.length === 0 ? (
                <p className="text-foreground-subtle">No tasks found.</p>
              ) : (
                <div className="space-y-1.5">
                  {detail.recent_tasks.map((t) => (
                    <div key={t.id} className="rounded-lg border px-3 py-2">
                      <div className="font-medium text-foreground">{t.name}</div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-foreground-subtle">
                        <span className="font-mono">{t.code} · {t.group_name ?? "Personal"}</span>
                        <Pill tone={statusTone(t.status)}>{STATUS_LABELS[t.status] ?? t.status}</Pill>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}
