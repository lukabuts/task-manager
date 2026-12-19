"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Cpu,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { GitHubIcon, GoogleIcon } from "@/components/auth/OAuthButtons";
import { Avatar } from "@/components/ui/Avatar";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { apiFetch } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import type { AdminMePayload, AdminSection } from "./types";

const NAV_ITEMS: Array<{
  section: AdminSection;
  href: string;
  label: string;
  group: "Core" | "Control Plane";
  icon: typeof LayoutDashboard;
}> = [
  { section: "overview", href: "/admin", label: "Overview", group: "Core", icon: LayoutDashboard },
  { section: "users", href: "/admin/users", label: "Users", group: "Core", icon: Users },
  { section: "tasks", href: "/admin/tasks", label: "Tasks", group: "Core", icon: ListTodo },
  { section: "groups", href: "/admin/groups", label: "Groups", group: "Core", icon: FolderKanban },
  { section: "controls", href: "/admin/controls", label: "Controls & Flags", group: "Control Plane", icon: SlidersHorizontal },
  { section: "security", href: "/admin/security", label: "Security & OAuth", group: "Control Plane", icon: ShieldCheck },
  { section: "audit", href: "/admin/audit", label: "Audit Logs", group: "Control Plane", icon: Activity },
  { section: "system", href: "/admin/system", label: "System Health", group: "Control Plane", icon: Cpu },
];

export function AdminShell({
  adminData,
  activeSection,
  onNavigate,
  maintenanceEnabled,
  onToggleMaintenance,
  children,
}: {
  adminData: AdminMePayload;
  activeSection: AdminSection;
  onNavigate: (section: AdminSection) => void;
  maintenanceEnabled: boolean;
  onToggleMaintenance: () => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        setQuery("");
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.href = "/admin";
    }
  }, []);

  const currentLabel = NAV_ITEMS.find((n) => n.section === activeSection)?.label ?? "Overview";

  const filteredPalette = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [
      ...NAV_ITEMS.map((i) => ({
        id: i.section,
        label: i.label,
        hint: i.href,
        icon: i.icon,
        run: () => onNavigate(i.section),
      })),
      {
        id: "maint",
        label: maintenanceEnabled ? "Disable Maintenance Mode" : "Enable Maintenance Mode",
        hint: "Live control",
        icon: AlertTriangle,
        run: onToggleMaintenance,
      },
      {
        id: "app",
        label: "Open Organizer Workspace",
        hint: "/en/app",
        icon: ExternalLink,
        run: () => {
          window.location.href = "/en/app";
        },
      },
    ];
    if (!q) return list;
    return list.filter(
      (i) => i.label.toLowerCase().includes(q) || i.hint.toLowerCase().includes(q)
    );
  }, [maintenanceEnabled, onNavigate, onToggleMaintenance, query]);

  const sidebar = (
    <div className="flex h-full flex-col border-r bg-surface">
      <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
        <button
          type="button"
          onClick={() => {
            onNavigate("overview");
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex size-7 items-center justify-center rounded-lg bg-foreground text-surface">
            <ShieldCheck className="size-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-foreground">Organizer</div>
            <div className="text-[11px] font-medium text-foreground-subtle">Admin Console</div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="btn btn-ghost btn-icon btn-sm lg:hidden"
        >
          <X className="size-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {(["Core", "Control Plane"] as const).map((group) => (
          <div key={group}>
            <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
              {group}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.section;
                return (
                  <button
                    key={item.section}
                    type="button"
                    onClick={() => {
                      onNavigate(item.section);
                      setMobileOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                      active
                        ? "bg-surface-subtle font-semibold text-foreground"
                        : "text-foreground-muted hover:bg-surface-subtle/60 hover:text-foreground"
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", active ? "text-foreground" : "text-foreground-subtle")} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-2 border-t p-3">
        <Link
          href="/en/app"
          className="flex w-full items-center justify-between rounded-lg border bg-surface-subtle/60 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle"
        >
          <span>Open User App</span>
          <ExternalLink className="size-3.5 text-foreground-subtle" />
        </Link>

        <div className="flex items-center gap-2.5 rounded-lg bg-surface-subtle/50 px-2.5 py-2">
          <Avatar name={adminData.admin.name} photo={adminData.admin.photo} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-foreground">
                {adminData.admin.name}
              </span>
              {adminData.provider === "google" ? (
                <GoogleIcon className="size-3 shrink-0" />
              ) : (
                <GitHubIcon className="size-3 shrink-0" />
              )}
            </div>
            <div className="truncate text-[11px] text-foreground-subtle">
              {adminData.admin.email}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="rounded-md p-1.5 text-foreground-subtle hover:bg-surface hover:text-rose-600 dark:hover:text-rose-400"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 lg:block">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-zinc-950/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-64">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-md lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="btn btn-secondary btn-icon btn-sm lg:hidden"
            >
              <Menu className="size-4" />
            </button>
            <span className="hidden text-xs text-foreground-subtle sm:inline">/admin</span>
            <h1 className="truncate text-sm font-semibold text-foreground">{currentLabel}</h1>
            {maintenanceEnabled && (
              <button
                type="button"
                onClick={() => onNavigate("controls")}
                className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300"
              >
                <AlertTriangle className="size-3" />
                Maintenance ON
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPaletteOpen(true);
                setQuery("");
              }}
              className="btn btn-secondary btn-sm text-foreground-muted"
            >
              <Search className="size-3.5" />
              <span className="hidden sm:inline">Jump...</span>
              <span className="kbd hidden sm:inline-flex">⌘K</span>
            </button>
            <ThemeToggle />
            <button type="button" onClick={handleLogout} className="btn btn-ghost btn-sm hidden sm:inline-flex">
              <LogOut className="size-3.5" />
              Sign out
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]">
          <div className="fixed inset-0 bg-zinc-950/50 backdrop-blur-sm" onClick={() => setPaletteOpen(false)} />
          <div className="card relative z-10 w-full max-w-lg overflow-hidden shadow-lift">
            <div className="flex items-center gap-2.5 border-b px-4 py-3">
              <Search className="size-4 text-foreground-subtle" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to section or toggle a control..."
                className="w-full bg-transparent text-sm text-foreground placeholder:text-foreground-subtle focus:outline-none"
              />
              <span className="kbd">ESC</span>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filteredPalette.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.run();
                      setPaletteOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-surface-subtle"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="size-4 text-foreground-subtle" />
                      {item.label}
                    </span>
                    <span className="font-mono text-[10px] text-foreground-subtle">{item.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
