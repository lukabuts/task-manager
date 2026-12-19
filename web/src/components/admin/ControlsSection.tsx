"use client";

import { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import type { AdminSettings } from "./types";
import { Pill, ToggleSwitch } from "./ui";

const FLAG_META: Array<{ key: keyof AdminSettings["feature_flags"]; label: string; desc: string }> = [
  { key: "kanban_view", label: "Kanban Board View", desc: "Drag-and-drop status columns inside user workspaces." },
  { key: "calendar_view", label: "Calendar View", desc: "Monthly due-date calendar view for tasks." },
  { key: "group_invitations", label: "Group Invitations", desc: "Allow group owners/admins to invite teammates via email link." },
  { key: "public_oauth_google", label: "Google Sign-In (Public Users)", desc: "Show Google OAuth button on public login/register pages." },
  { key: "public_oauth_github", label: "GitHub Sign-In (Public Users)", desc: "Show GitHub OAuth button on public login/register pages." },
];

export function ControlsSection({
  onMaintenanceChange,
}: {
  onMaintenanceChange: (enabled: boolean) => void;
}) {
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const load = useCallback(async () => {
    const res = await apiFetch<{ settings: AdminSettings }>("/admin/settings");
    setSettings(res.settings);
    onMaintenanceChange(Boolean(res.settings.maintenance_mode.enabled));
  }, [onMaintenanceChange]);

  useEffect(() => {
    load();
  }, [load]);

  async function save<K extends keyof AdminSettings>(key: K, value: Partial<AdminSettings[K]>) {
    const res = await apiFetch<{ settings: AdminSettings }>(`/admin/settings/${key}`, {
      method: "PATCH",
      body: value,
    });
    setSettings(res.settings);
    if (key === "maintenance_mode") {
      onMaintenanceChange(Boolean(res.settings.maintenance_mode.enabled));
    }
    notify("Saved and applied live");
  }

  if (!settings) return null;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-40 rounded-xl bg-foreground px-4 py-2.5 text-xs font-medium text-surface shadow-lift">
          {toast}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Maintenance Mode</h2>
              <p className="mt-0.5 text-xs text-foreground-subtle">
                Returns 503 for non-admin API traffic and shows the maintenance screen inside <code className="font-mono">/app</code>.
              </p>
            </div>
            <ToggleSwitch
              checked={settings.maintenance_mode.enabled}
              onChange={(enabled) => save("maintenance_mode", { enabled })}
              label="Maintenance mode"
            />
          </div>
          <div className="flex gap-2">
            <input
              value={settings.maintenance_mode.message}
              onChange={(e) =>
                setSettings((s) => (s ? { ...s, maintenance_mode: { ...s.maintenance_mode, message: e.target.value } } : s))
              }
              className="input input-sm flex-1"
            />
            <button
              type="button"
              onClick={() => save("maintenance_mode", { message: settings.maintenance_mode.message })}
              className="btn btn-secondary btn-sm"
            >
              <Save className="size-3.5" /> Save
            </button>
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div>
              <h3 className="text-xs font-semibold text-foreground">Public Signups</h3>
              <p className="text-[11px] text-foreground-subtle">Pause new registrations across email and OAuth.</p>
            </div>
            <ToggleSwitch
              checked={settings.public_signups.enabled}
              onChange={(enabled) => save("public_signups", { enabled })}
              label="Public signups"
            />
          </div>
        </div>

        <div className="card space-y-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Global Announcement Banner</h2>
              <p className="mt-0.5 text-xs text-foreground-subtle">
                Rendered at the top of the workspace for all logged-in users.
              </p>
            </div>
            <ToggleSwitch
              checked={settings.announcement_banner.enabled}
              onChange={(enabled) => save("announcement_banner", { enabled })}
              label="Announcement banner"
            />
          </div>
          <input
            value={settings.announcement_banner.text}
            placeholder="Write a concise announcement..."
            onChange={(e) =>
              setSettings((s) => (s ? { ...s, announcement_banner: { ...s.announcement_banner, text: e.target.value } } : s))
            }
            className="input input-sm"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={settings.announcement_banner.severity}
              onChange={(e) =>
                save("announcement_banner", {
                  severity: e.target.value as "info" | "warning" | "critical",
                })
              }
              className="select input-sm w-40"
            >
              <option value="info">Info (Default)</option>
              <option value="warning">Warning (Amber)</option>
              <option value="critical">Critical (Rose)</option>
            </select>
            <button
              type="button"
              onClick={() =>
                save("announcement_banner", {
                  text: settings.announcement_banner.text,
                  severity: settings.announcement_banner.severity,
                })
              }
              className="btn btn-primary btn-sm"
            >
              <Save className="size-3.5" /> Save Banner
            </button>
          </div>
        </div>
      </div>

      <div className="card flex flex-wrap items-end justify-between gap-4 p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="label">Max Tasks per User</label>
            <input
              type="number"
              min={10}
              max={50000}
              value={settings.task_limits.max_tasks_per_user}
              onChange={(e) =>
                setSettings((s) =>
                  s ? { ...s, task_limits: { ...s.task_limits, max_tasks_per_user: Number(e.target.value) } } : s
                )
              }
              className="input input-sm w-36"
            />
          </div>
          <div>
            <label className="label">Max Groups per User</label>
            <input
              type="number"
              min={1}
              max={500}
              value={settings.task_limits.max_groups_per_user}
              onChange={(e) =>
                setSettings((s) =>
                  s ? { ...s, task_limits: { ...s.task_limits, max_groups_per_user: Number(e.target.value) } } : s
                )
              }
              className="input input-sm w-36"
            />
          </div>
        </div>
        <button type="button" onClick={() => save("task_limits", settings.task_limits)} className="btn btn-secondary btn-sm">
          <Save className="size-3.5" /> Save Quotas
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Feature Flags</h2>
            <p className="text-xs text-foreground-subtle">Persisted in MySQL <code className="font-mono">app_settings</code></p>
          </div>
          <Pill tone="brand">Live</Pill>
        </div>
        <div className="divide-y">
          {FLAG_META.map((f) => (
            <div key={f.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">{f.label}</span>
                  <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-foreground-subtle">
                    {f.key}
                  </code>
                </div>
                <p className="mt-0.5 text-[11px] text-foreground-subtle">{f.desc}</p>
              </div>
              <ToggleSwitch
                checked={Boolean(settings.feature_flags[f.key])}
                onChange={(val) => save("feature_flags", { [f.key]: val })}
                label={f.label}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
