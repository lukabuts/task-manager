"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Lock, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { GitHubIcon, GoogleIcon } from "@/components/auth/OAuthButtons";
import { apiFetch } from "@/lib/client-api";
import { fmtDateTime, fmtRelative } from "./types";
import { Pill, statusTone, ToggleSwitch } from "./ui";

interface SecurityPayload {
  policy: {
    admin_email: string;
    password_auth_disabled: boolean;
    admin_has_password: boolean;
    google_configured: boolean;
    github_configured: boolean;
    allow_github_admin_login: boolean;
    google_callback_url: string;
    github_callback_url: string;
    google_sub_pinned: boolean;
    github_id_pinned: boolean;
    current_provider: "google" | "github" | null;
    current_subject: string | null;
  };
  sessions: Array<{
    id: number;
    name: string;
    provider: string;
    is_admin_oauth: boolean;
    is_current: boolean;
    last_used_at: string | null;
    created_at: string | null;
  }>;
  total_user_tokens: number;
  denied_attempts: Array<{
    id: number;
    email: string;
    target: string | null;
    severity: string;
    metadata: Record<string, unknown>;
    ip_address: string | null;
    created_at: string | null;
  }>;
}

export function SecuritySection() {
  const [data, setData] = useState<SecurityPayload | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch<SecurityPayload>("/admin/security");
    setData(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copy = (value: string, key: string) => {
    navigator.clipboard?.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  async function toggleGithub(allow: boolean) {
    if (!allow && data?.policy.current_provider === "github") {
      if (!window.confirm("You are currently signed in via GitHub. Disabling GitHub admin login will immediately lock this session. Continue?")) {
        return;
      }
    }
    await apiFetch("/admin/settings/auth_controls", {
      method: "PATCH",
      body: { allow_github_admin_login: allow },
    });
    notify(`GitHub admin login ${allow ? "enabled" : "disabled"}`);
    await load();
  }

  async function revoke(tokenId: number) {
    await apiFetch(`/admin/security/sessions/${tokenId}`, { method: "DELETE" });
    notify("Session token revoked");
    await load();
  }

  async function revokeOthers() {
    const res = await apiFetch<{ revoked_count: number }>("/admin/security/sessions/revoke-others", { method: "POST" });
    notify(`Revoked ${res.revoked_count} other session(s)`);
    await load();
  }

  if (!data) return null;
  const { policy } = data;
  const pinEnvKey = policy.current_provider === "github" ? "ADMIN_GITHUB_ID" : "ADMIN_GOOGLE_SUB";
  const pinSnippet = `${pinEnvKey}=${policy.current_subject ?? ""}`;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-40 rounded-xl bg-foreground px-4 py-2.5 text-xs font-medium text-surface shadow-lift">
          {toast}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-4 p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldCheck className="size-4 text-emerald-500" />
                Single-Admin OAuth Policy
              </h2>
              <p className="mt-0.5 text-xs text-foreground-subtle">
                Enforced on every <code className="font-mono">/api/v1/admin/*</code> request
              </p>
            </div>
            <Pill tone="emerald">Hardened</Pill>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-surface-subtle/60 px-3 py-2.5">
              <span className="text-foreground-muted">Allowlisted Admin Email</span>
              <code className="font-mono font-semibold text-foreground">{policy.admin_email}</code>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-subtle/60 px-3 py-2.5">
              <span className="flex items-center gap-1.5 text-foreground-muted"><Lock className="size-3.5" /> Password Login</span>
              <Pill tone={policy.admin_has_password ? "amber" : "rose"}>
                {policy.admin_has_password ? "Blocked (hash present)" : "Disabled (password=null)"}
              </Pill>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-subtle/60 px-3 py-2.5">
              <span className="text-foreground-muted">Immutable Subject Pinning</span>
              <div className="flex gap-1.5">
                <Pill tone={policy.google_sub_pinned ? "emerald" : "amber"}>Google {policy.google_sub_pinned ? "Pinned" : "Unpinned"}</Pill>
                <Pill tone={policy.github_id_pinned ? "emerald" : "amber"}>GitHub {policy.github_id_pinned ? "Pinned" : "Unpinned"}</Pill>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-subtle/60 px-3 py-2.5">
              <span className="text-foreground-muted">Wildcard Sanctum Tokens</span>
              <Pill tone="emerald">Explicitly Rejected</Pill>
            </div>
          </div>

          {policy.current_subject && (
            <div className="rounded-xl border border-brand-300 bg-brand-50/60 p-3 text-xs dark:border-brand-700/50 dark:bg-brand-950/20">
              <div className="font-semibold text-foreground">Pin your immutable {policy.current_provider} ID</div>
              <p className="mt-1 text-[11px] text-foreground-muted">
                Add this line to <code className="font-mono">/var/www/task-manager/.env</code> and re-run <code className="font-mono">config:cache</code>:
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                <code className="flex-1 truncate rounded border bg-surface px-2.5 py-1.5 font-mono text-[11px]">
                  {pinSnippet}
                </code>
                <button type="button" onClick={() => copy(pinSnippet, "pin")} className="btn btn-secondary btn-icon btn-sm">
                  {copied === "pin" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="card space-y-4 p-5">
          <h2 className="text-sm font-semibold text-foreground">Identity Providers</h2>

          <div className="rounded-xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <GoogleIcon className="size-5" />
                <div>
                  <div className="text-xs font-semibold text-foreground">Google OAuth 2.0 / OIDC</div>
                  <div className="text-[11px] text-foreground-subtle">PKCE S256 · verified email required</div>
                </div>
              </div>
              <Pill tone={policy.google_configured ? "emerald" : "amber"}>
                {policy.google_configured ? "Configured" : "Missing keys"}
              </Pill>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <code className="flex-1 truncate rounded bg-surface-subtle px-2 py-1 font-mono text-[10px]">
                {policy.google_callback_url}
              </code>
              <button type="button" onClick={() => copy(policy.google_callback_url, "gcb")} className="btn btn-ghost btn-icon btn-sm">
                {copied === "gcb" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
              </button>
            </div>
          </div>

          <div className="rounded-xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <GitHubIcon className="size-5" />
                <div>
                  <div className="text-xs font-semibold text-foreground">GitHub OAuth 2.0</div>
                  <div className="text-[11px] text-foreground-subtle">Primary verified email required</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Pill tone={policy.github_configured ? "emerald" : "amber"}>
                  {policy.github_configured ? "Configured" : "Missing keys"}
                </Pill>
                <ToggleSwitch
                  checked={policy.allow_github_admin_login}
                  onChange={toggleGithub}
                  label="Allow GitHub admin login"
                />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <code className="flex-1 truncate rounded bg-surface-subtle px-2 py-1 font-mono text-[10px]">
                {policy.github_callback_url}
              </code>
              <button type="button" onClick={() => copy(policy.github_callback_url, "ghcb")} className="btn btn-ghost btn-icon btn-sm">
                {copied === "ghcb" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Active Admin Sessions ({data.sessions.length})</h2>
            <p className="text-xs text-foreground-subtle">Total active Sanctum tokens platform-wide: {data.total_user_tokens}</p>
          </div>
          {data.sessions.length > 1 && (
            <button type="button" onClick={revokeOthers} className="btn btn-danger-ghost btn-sm border border-rose-200 dark:border-rose-900/60">
              Revoke Other Sessions
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-surface-subtle/70 text-[11px] font-semibold uppercase text-foreground-subtle">
              <tr>
                <th className="px-5 py-2.5">Provider</th>
                <th className="px-5 py-2.5">Scope</th>
                <th className="px-5 py-2.5">Created</th>
                <th className="px-5 py-2.5">Last Used</th>
                <th className="px-5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.sessions.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      {s.provider === "google" ? <GoogleIcon className="size-4" /> : <GitHubIcon className="size-4" />}
                      <span className="font-medium capitalize">{s.provider}</span>
                      {s.is_current && <Pill tone="brand">Current</Pill>}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <Pill tone={s.is_admin_oauth ? "emerald" : "amber"}>
                      {s.is_admin_oauth ? "admin-oauth" : "legacy"}
                    </Pill>
                  </td>
                  <td className="px-5 py-3 text-foreground-muted">{fmtDateTime(s.created_at)}</td>
                  <td className="px-5 py-3 text-foreground-muted">{fmtRelative(s.last_used_at)}</td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" onClick={() => revoke(s.id)} className="btn btn-danger-ghost btn-sm">
                      <Trash2 className="size-3.5" /> Revoke
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b px-5 py-4">
          <ShieldAlert className="size-4 text-rose-500" />
          <h2 className="text-sm font-semibold text-foreground">Blocked Sign-In Attempts ({data.denied_attempts.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-surface-subtle/70 text-[11px] font-semibold uppercase text-foreground-subtle">
              <tr>
                <th className="px-5 py-2.5">Email</th>
                <th className="px-5 py-2.5">Target</th>
                <th className="px-5 py-2.5">Code</th>
                <th className="px-5 py-2.5">IP</th>
                <th className="px-5 py-2.5">When</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.denied_attempts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-foreground-subtle">
                    No blocked attempts recorded yet.
                  </td>
                </tr>
              ) : (
                data.denied_attempts.map((d) => (
                  <tr key={d.id}>
                    <td className="px-5 py-3 font-medium text-foreground">{d.email}</td>
                    <td className="px-5 py-3 font-mono text-[11px] text-foreground-muted">{d.target ?? "—"}</td>
                    <td className="px-5 py-3">
                      <Pill tone={statusTone(d.severity)}>{String(d.metadata.code ?? "denied")}</Pill>
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-foreground-subtle">{d.ip_address ?? "—"}</td>
                    <td className="px-5 py-3 text-foreground-subtle">{fmtRelative(d.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
