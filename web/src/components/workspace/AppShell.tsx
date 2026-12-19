"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/ThemeProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Avatar } from "@/components/ui/Avatar";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useBodyScrollLock, useEscape } from "@/components/ui/Modal";
import { CommandPalette } from "@/components/workspace/CommandPalette";
import { CreateGroupModal } from "@/components/groups/CreateGroupModal";
import { CreateTaskModal } from "@/components/tasks/CreateTaskModal";
import type { GroupSummary, Locale, User } from "@/types";
import type { Dictionary } from "@/i18n";

export function AppShell({
  user,
  initialGroups,
  pendingInvitationsCount,
  locale,
  dict,
  announcementBanner,
  children,
}: {
  user: User;
  initialGroups: GroupSummary[];
  pendingInvitationsCount: number;
  locale: Locale;
  dict: Dictionary;
  announcementBanner?: { enabled: boolean; severity: "info" | "warning" | "critical"; text: string };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrateFromUser } = useTheme();

  useEffect(() => {
    hydrateFromUser(user);
  }, [user, hydrateFromUser]);

  const [groups, setGroups] = useState<GroupSummary[]>(initialGroups);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);

  useEffect(() => {
    setGroups(initialGroups);
  }, [initialGroups]);

  useBodyScrollLock(mobileOpen);
  useEscape(mobileOpen, () => setMobileOpen(false));

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        return;
      }

      if (
        e.key.toLowerCase() === "c" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey &&
        !cmdOpen &&
        !createTaskOpen &&
        !createGroupOpen &&
        !mobileOpen
      ) {
        const target = e.target as HTMLElement | null;
        if (
          target?.closest(
            'input, textarea, select, [contenteditable="true"], [role="dialog"]'
          )
        ) {
          return;
        }
        if (document.querySelector('[role="dialog"]')) {
          return;
        }
        e.preventDefault();
        setCreateTaskOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cmdOpen, createTaskOpen, createGroupOpen, mobileOpen]);

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push(`/${locale}`);
    router.refresh();
  }

  const navItems = [
    {
      href: `/${locale}/app`,
      label: dict.nav.dashboard,
      icon: LayoutDashboard,
      active: pathname === `/${locale}/app`,
      badge: pendingInvitationsCount > 0 ? pendingInvitationsCount : undefined,
    },
    {
      href: `/${locale}/app/tasks`,
      label: dict.nav.myTasks,
      icon: CheckSquare,
      active: pathname === `/${locale}/app/tasks`,
    },
    {
      href: `/${locale}/app/groups`,
      label: dict.nav.groups,
      icon: Users,
      active: pathname === `/${locale}/app/groups`,
    },
  ];

  // Resolve top bar context label on desktop
  let contextTitle = dict.nav.dashboard;
  let contextGroup: GroupSummary | undefined;
  if (pathname === `/${locale}/app/tasks`) {
    contextTitle = dict.nav.myTasks;
  } else if (pathname === `/${locale}/app/groups`) {
    contextTitle = dict.nav.groups;
  } else if (pathname === `/${locale}/app/settings`) {
    contextTitle = dict.nav.settings;
  } else if (pathname.startsWith(`/${locale}/app/groups/`)) {
    const slug = pathname.split("/")[4];
    contextGroup = groups.find((g) => g.slug === slug);
    contextTitle = contextGroup ? contextGroup.name : dict.nav.groups;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col border-r bg-surface">
      {/* Brand Header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
        <BrandLogo locale={locale} href={`/${locale}/app`} size="sm" />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label={dict.common.close}
          className="btn btn-ghost btn-icon btn-sm lg:hidden"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Quick Search + Create */}
      <div className="shrink-0 space-y-2 p-3">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            setCmdOpen(true);
          }}
          className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-surface-subtle/60 px-2.5 text-xs text-foreground-muted transition-colors hover:border-border-strong hover:text-foreground"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search className="size-3.5 shrink-0" />
            <span className="truncate">{dict.nav.searchHint}</span>
          </span>
          <span className="kbd shrink-0">⌘K</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            setCreateTaskOpen(true);
          }}
          className="btn btn-primary w-full justify-center"
        >
          <Plus className="size-4" />
          {dict.nav.newTask}
        </button>
      </div>

      {/* Navigation + Groups */}
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-1">
        <nav aria-label={dict.landing.navMenu} className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                  item.active
                    ? "bg-surface-subtle text-foreground font-semibold"
                    : "text-foreground-muted hover:bg-surface-subtle/60 hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      "size-4",
                      item.active ? "text-foreground" : "text-foreground-subtle"
                    )}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span className="tabular rounded-full bg-brand-400 px-1.5 py-0.5 text-[10px] font-semibold text-brand-foreground">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Groups Tree */}
        <div>
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground-subtle">
              {dict.nav.groups}
            </span>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setCreateGroupOpen(true);
              }}
              title={dict.nav.newGroup}
              aria-label={dict.nav.newGroup}
              className="rounded-md p-1 text-foreground-subtle transition-colors hover:bg-surface-subtle hover:text-foreground"
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          <div className="space-y-0.5">
            {groups.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setCreateGroupOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg border border-dashed px-2.5 py-2 text-xs text-foreground-muted transition-colors hover:border-border-strong hover:text-foreground"
              >
                <FolderKanban className="size-3.5" />
                <span>{dict.nav.newGroup}</span>
              </button>
            ) : (
              groups.map((g) => {
                const href = `/${locale}/app/groups/${g.slug}`;
                const active = pathname === href;
                return (
                  <Link
                    key={g.id}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                      active
                        ? "bg-surface-subtle font-semibold text-foreground"
                        : "text-foreground-muted hover:bg-surface-subtle/60 hover:text-foreground"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: g.color }}
                      />
                      <span className="truncate">{g.name}</span>
                    </span>
                    {typeof g.open_tasks_count === "number" && (
                      <span className="tabular font-mono text-[11px] text-foreground-subtle">
                        {g.open_tasks_count}
                      </span>
                    )}
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Footer User & Settings */}
      <div className="shrink-0 space-y-2 border-t p-3">
        {user.is_admin && (
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between rounded-lg border border-brand-500/30 bg-brand-50/70 px-2.5 py-2 text-[13px] font-semibold text-foreground transition-colors hover:bg-brand-100/80 dark:bg-brand-500/10 dark:hover:bg-brand-500/20"
          >
            <span className="flex items-center gap-2.5">
              <ShieldCheck className="size-4 text-brand-600 dark:text-brand-400" />
              <span>Admin Panel</span>
            </span>
            <span className="font-mono text-[10px] text-foreground-subtle">/admin</span>
          </Link>
        )}

        <Link
          href={`/${locale}/app/settings`}
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
            pathname === `/${locale}/app/settings`
              ? "bg-surface-subtle font-semibold text-foreground"
              : "text-foreground-muted hover:bg-surface-subtle/60 hover:text-foreground"
          )}
        >
          <Settings
            className={cn(
              "size-4",
              pathname === `/${locale}/app/settings`
                ? "text-foreground"
                : "text-foreground-subtle"
            )}
          />
          <span>{dict.nav.settings}</span>
        </Link>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-subtle/60 px-2.5 py-2">
          <Link
            href={`/${locale}/app/settings`}
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2.5"
          >
            <Avatar name={user.name} photo={user.photo} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-foreground-subtle">
                {user.email}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            title={dict.nav.logout}
            aria-label={dict.nav.logout}
            className="shrink-0 rounded-md p-1.5 text-foreground-subtle transition-colors hover:bg-surface hover:text-rose-600 dark:hover:text-rose-400"
          >
            <LogOut className="size-4" />
          </button>
        </div>

        <nav
          aria-label={dict.legal.legalNavLabel}
          className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 px-1 text-[10px] text-foreground-subtle"
        >
          <Link
            href={`/${locale}/legal/privacy`}
            onClick={() => setMobileOpen(false)}
            className="hover:text-foreground"
          >
            {dict.footer.privacy}
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href={`/${locale}/legal/terms`}
            onClick={() => setMobileOpen(false)}
            className="hover:text-foreground"
          >
            {dict.footer.terms}
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href={`/${locale}/legal`}
            onClick={() => setMobileOpen(false)}
            className="hover:text-foreground"
          >
            {dict.footer.legalCenter}
          </Link>
        </nav>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-background">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[2px] animate-fade-in lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="h-full w-72 max-w-[85vw] animate-slide-in-left"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {announcementBanner?.enabled && announcementBanner.text && (
          <div
            className={cn(
              "flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium",
              announcementBanner.severity === "critical"
                ? "bg-rose-600 text-white"
                : announcementBanner.severity === "warning"
                ? "bg-amber-400 text-amber-950"
                : "bg-foreground text-surface"
            )}
          >
            <Megaphone className="size-3.5 shrink-0" />
            <span>{announcementBanner.text}</span>
          </div>
        )}

        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b bg-background/85 px-3 backdrop-blur-md sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="btn btn-secondary btn-icon btn-sm shrink-0 lg:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div className="lg:hidden">
              <BrandLogo locale={locale} href={`/${locale}/app`} size="sm" />
            </div>

            {/* Desktop Context Breadcrumb */}
            <div className="hidden min-w-0 items-center gap-2 lg:flex">
              {contextGroup && (
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: contextGroup.color }}
                />
              )}
              <span className="truncate text-sm font-medium text-foreground">
                {contextTitle}
              </span>
              {contextGroup && (
                <span className="rounded border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground-subtle">
                  {contextGroup.key}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label={dict.nav.searchHint}
              className="btn btn-secondary btn-icon btn-sm lg:hidden"
            >
              <Search className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setCreateGroupOpen(true)}
              className="btn btn-secondary btn-sm hidden sm:inline-flex"
            >
              <Plus className="size-3.5" />
              {dict.nav.newGroup}
            </button>
            <LanguageSwitcher locale={locale} compact />
            <ThemeToggle persist />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-6 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-surface/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="mx-auto grid h-14 max-w-md grid-cols-5 items-center px-1">
          <Link
            href={`/${locale}/app`}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[10px] font-medium transition-colors",
              pathname === `/${locale}/app`
                ? "text-foreground"
                : "text-foreground-subtle"
            )}
          >
            <LayoutDashboard className="size-4" />
            <span className="w-full truncate text-center">
              {locale === "ka" ? "მთავარი" : dict.nav.dashboard}
            </span>
          </Link>

          <Link
            href={`/${locale}/app/tasks`}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[10px] font-medium transition-colors",
              pathname === `/${locale}/app/tasks`
                ? "text-foreground"
                : "text-foreground-subtle"
            )}
          >
            <CheckSquare className="size-4" />
            <span className="w-full truncate text-center">
              {dict.nav.myTasks}
            </span>
          </Link>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setCreateTaskOpen(true)}
              aria-label={dict.nav.newTask}
              className="inline-flex size-10 items-center justify-center rounded-full bg-brand-400 text-brand-foreground shadow-card transition-colors hover:bg-brand-300"
            >
              <Plus className="size-5" />
            </button>
          </div>

          <Link
            href={`/${locale}/app/groups`}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[10px] font-medium transition-colors",
              pathname.startsWith(`/${locale}/app/groups`)
                ? "text-foreground"
                : "text-foreground-subtle"
            )}
          >
            <Users className="size-4" />
            <span className="w-full truncate text-center">
              {dict.nav.groups}
            </span>
          </Link>

          <Link
            href={`/${locale}/app/settings`}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[10px] font-medium transition-colors",
              pathname === `/${locale}/app/settings`
                ? "text-foreground"
                : "text-foreground-subtle"
            )}
          >
            <Settings className="size-4" />
            <span className="w-full truncate text-center">
              {locale === "ka" ? "პარამ." : dict.nav.settings}
            </span>
          </Link>
        </div>
      </nav>

      {/* Global Modals */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        locale={locale}
        dict={dict}
        groups={groups}
        onNewTask={() => setCreateTaskOpen(true)}
        onNewGroup={() => setCreateGroupOpen(true)}
      />

      <CreateGroupModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        dict={dict}
        onCreated={(group) => {
          setGroups((prev) => [group, ...prev]);
          router.push(`/${locale}/app/groups/${group.slug}`);
          router.refresh();
        }}
      />

      <CreateTaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        groups={groups}
        dict={dict}
        onCreated={() => {
          router.refresh();
        }}
      />
    </div>
  );
}
