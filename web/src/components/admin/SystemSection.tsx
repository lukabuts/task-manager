"use client";

import { useCallback, useEffect, useState } from "react";
import { Cpu, Database, Download, RefreshCw, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import { Pill } from "./ui";

interface SystemPayload {
  php_version: string;
  laravel_version: string;
  mysql_version: string;
  environment: string;
  debug_mode: boolean;
  cache_driver: string;
  queue_driver: string;
  memory_usage_mb: number;
  disk: { free_gb: number; total_gb: number };
  database: {
    connection: string;
    name: string;
    size_mb: number;
    tables: Record<string, number>;
  };
}

export function SystemSection() {
  const [sys, setSys] = useState<SystemPayload | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch<SystemPayload>("/admin/system");
    setSys(res);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function clearCache() {
    setClearing(true);
    try {
      const res = await apiFetch<{ message: string }>("/admin/system/clear-cache", { method: "POST" });
      setToast(res.message);
      setTimeout(() => setToast(null), 2500);
    } finally {
      setClearing(false);
    }
  }

  if (!sys) return null;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-40 rounded-xl bg-foreground px-4 py-2.5 text-xs font-medium text-surface shadow-lift">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-foreground-muted">
          Live Laravel + MySQL health telemetry and clean JSON backup exports.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={load} className="btn btn-secondary btn-sm">
            <RefreshCw className="size-3.5" /> Refresh
          </button>
          <button type="button" disabled={clearing} onClick={clearCache} className="btn btn-secondary btn-sm">
            <Sparkles className="size-3.5" /> {clearing ? "Clearing..." : "Clear Cache"}
          </button>
          <a href="/api/proxy/admin/system/backup.json" className="btn btn-primary btn-sm">
            <Download className="size-3.5" /> Download JSON Backup
          </a>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Cpu className="size-4 text-foreground-subtle" /> Runtime Stack
          </div>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between"><dt className="text-foreground-muted">PHP Version</dt><dd className="font-mono font-medium">{sys.php_version}</dd></div>
            <div className="flex justify-between"><dt className="text-foreground-muted">Laravel Version</dt><dd className="font-mono font-medium">{sys.laravel_version}</dd></div>
            <div className="flex justify-between"><dt className="text-foreground-muted">Environment</dt><dd><Pill tone={sys.environment === "production" ? "emerald" : "amber"}>{sys.environment}</Pill></dd></div>
            <div className="flex justify-between"><dt className="text-foreground-muted">Debug Mode</dt><dd><Pill tone={sys.debug_mode ? "rose" : "emerald"}>{sys.debug_mode ? "ON" : "OFF"}</Pill></dd></div>
            <div className="flex justify-between"><dt className="text-foreground-muted">Cache / Queue</dt><dd className="font-mono">{sys.cache_driver} / {sys.queue_driver}</dd></div>
            <div className="flex justify-between"><dt className="text-foreground-muted">PHP Memory</dt><dd className="tabular font-mono">{sys.memory_usage_mb} MB</dd></div>
          </dl>
        </div>

        <div className="card space-y-3 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Database className="size-4 text-emerald-500" /> Database &amp; Storage
          </div>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between"><dt className="text-foreground-muted">Engine</dt><dd className="font-mono font-medium">{sys.database.connection} ({sys.mysql_version})</dd></div>
            <div className="flex justify-between"><dt className="text-foreground-muted">Schema</dt><dd className="font-mono">{sys.database.name}</dd></div>
            <div className="flex justify-between"><dt className="text-foreground-muted">DB Size</dt><dd className="tabular font-mono">{sys.database.size_mb} MB</dd></div>
            <div className="flex justify-between"><dt className="text-foreground-muted">Disk Free / Total</dt><dd className="tabular font-mono">{sys.disk.free_gb} / {sys.disk.total_gb} GB</dd></div>
          </dl>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-sm font-semibold text-foreground">Live Table Row Counts</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Object.entries(sys.database.tables).map(([table, count]) => (
            <div key={table} className="rounded-xl border bg-surface-subtle/50 p-3">
              <div className="tabular text-xl font-semibold text-foreground">{count}</div>
              <div className="mt-0.5 font-mono text-[11px] text-foreground-subtle">{table}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
