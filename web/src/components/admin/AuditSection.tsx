"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Download, Search } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import { fmtDateTime, type AuditEntry } from "./types";
import { Pill, statusTone } from "./ui";

export function AuditSection() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [actionPrefix, setActionPrefix] = useState("");
  const [severity, setSeverity] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);

  const load = useCallback(async () => {
    const p = new URLSearchParams({ limit: "100" });
    if (search.trim()) p.set("search", search.trim());
    if (actionPrefix) p.set("action", actionPrefix);
    if (severity) p.set("severity", severity);
    const res = await apiFetch<{ total: number; logs: AuditEntry[] }>(`/admin/audit?${p.toString()}`);
    setLogs(res.logs);
    setTotal(res.total);
  }, [actionPrefix, search, severity]);

  useEffect(() => {
    const t = setTimeout(load, 120);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-foreground-subtle" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search actor, action, metadata..." className="input input-sm w-60 pl-8" />
          </div>
          <select value={actionPrefix} onChange={(e) => setActionPrefix(e.target.value)} className="select input-sm w-36">
            <option value="">All categories</option>
            <option value="auth.">Authentication</option>
            <option value="user.">Users</option>
            <option value="task.">Tasks</option>
            <option value="group.">Groups</option>
            <option value="settings.">Settings</option>
            <option value="session.">Sessions</option>
            <option value="system.">System</option>
          </select>
          <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="select input-sm w-32">
            <option value="">All severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        <div className="flex items-center gap-3">
          <span className="tabular text-xs text-foreground-subtle">{total} events</span>
          <a href="/api/proxy/admin/audit/export.json" className="btn btn-secondary btn-sm">
            <Download className="size-3.5" /> Export JSON
          </a>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="divide-y">
          {logs.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-foreground-subtle">No audit entries recorded yet.</div>
          ) : (
            logs.map((entry) => {
              const isOpen = expanded === entry.id;
              return (
                <div key={entry.id} className="text-xs">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : entry.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-subtle/40"
                  >
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      {isOpen ? <ChevronDown className="size-3.5 text-foreground-subtle" /> : <ChevronRight className="size-3.5 text-foreground-subtle" />}
                      <Pill tone={statusTone(entry.severity)}>{entry.action}</Pill>
                      <span className="font-medium text-foreground">{entry.actor_email}</span>
                      <span className="text-foreground-subtle">→ {entry.target_type}</span>
                      {entry.target_id && (
                        <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-foreground-muted">
                          {entry.target_id}
                        </code>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-[11px] text-foreground-subtle">
                      <span className="hidden font-mono sm:inline">{entry.ip_address ?? ""}</span>
                      <span className="tabular">{fmtDateTime(entry.created_at)}</span>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="border-t bg-surface-subtle/50 px-10 py-3">
                      <pre className="overflow-x-auto font-mono text-[11px] text-foreground-muted">
                        {JSON.stringify(entry.metadata, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
