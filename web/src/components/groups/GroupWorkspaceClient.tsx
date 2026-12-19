"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Columns3,
  Copy,
  Loader2,
  LogOut,
  Plus,
  Settings,
  Tag,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { cn, getBadgeTextColor, GROUP_COLORS } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { TaskWorkspace } from "@/components/tasks/TaskWorkspace";
import type {
  GroupInvitation,
  GroupRole,
  GroupSummary,
  Label,
  Locale,
  Task,
  User,
} from "@/types";
import type { Dictionary } from "@/i18n";

export function GroupWorkspaceClient({
  initialGroup,
  initialTasks,
  allGroups,
  currentUser,
  locale,
  dict,
}: {
  initialGroup: GroupSummary;
  initialTasks: Task[];
  allGroups: GroupSummary[];
  currentUser: User;
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const uid = useId();
  const { toast } = useToast();

  const [group, setGroup] = useState<GroupSummary>(initialGroup);
  const [members, setMembers] = useState<User[]>(initialGroup.members || []);
  const [invitations, setInvitations] = useState<GroupInvitation[]>(
    initialGroup.invitations || []
  );
  const [labels, setLabels] = useState<Label[]>(initialGroup.labels || []);
  const [tab, setTab] = useState<"board" | "members" | "settings">("board");

  useEffect(() => {
    setGroup(initialGroup);
    setMembers(initialGroup.members || []);
    setInvitations(initialGroup.invitations || []);
    setLabels(initialGroup.labels || []);
    setEditName(initialGroup.name);
    setEditKey(initialGroup.key);
    setEditDesc(initialGroup.description || "");
    setEditColor(initialGroup.color);
  }, [initialGroup]);

  // Invite form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "member" | "viewer">(
    "member"
  );
  const [directAdd, setDirectAdd] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const [inviteErr, setInviteErr] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Settings form
  const [editName, setEditName] = useState(initialGroup.name);
  const [editKey, setEditKey] = useState(initialGroup.key);
  const [editDesc, setEditDesc] = useState(initialGroup.description || "");
  const [editColor, setEditColor] = useState(initialGroup.color);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedSettings, setSavedSettings] = useState(false);

  // Label form
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState(GROUP_COLORS[1]);

  // Confirm dialogs
  const [memberToRemove, setMemberToRemove] = useState<number | null>(null);
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);

  const myRole = group.my_role || "member";
  const canManage = myRole === "owner" || myRole === "admin";
  const canWriteTasks = myRole !== "viewer";
  const isOwner = myRole === "owner";

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setInviteErr(null);
    setInviteMsg(null);
    setInviting(true);
    try {
      const res = await apiFetch<{
        added_directly: boolean;
        member?: User;
        invitation?: GroupInvitation;
      }>(`/groups/${group.id}/members/invite`, {
        method: "POST",
        body: {
          email: inviteEmail.trim(),
          role: inviteRole,
          direct_add: directAdd,
        },
      });
      if (res.added_directly && res.member) {
        setMembers((prev) => [...prev, res.member!]);
        const msg = `${res.member.name} ${dict.groups.members.addedDirect}`;
        setInviteMsg(msg);
        toast(msg);
      } else if (res.invitation) {
        setInvitations((prev) => [res.invitation!, ...prev]);
        setInviteMsg(dict.groups.members.inviteCreated);
        toast(dict.groups.members.inviteCreated);
      }
      setInviteEmail("");
    } catch (err) {
      setInviteErr(
        err instanceof ApiError ? err.message : dict.common.errorGeneric
      );
    } finally {
      setInviting(false);
    }
  }

  async function handleChangeRole(memberId: number, role: GroupRole) {
    try {
      const res = await apiFetch<{ member: User }>(
        `/groups/${group.id}/members/${memberId}`,
        {
          method: "PATCH",
          body: { role },
        }
      );
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? res.member : m))
      );
      toast(dict.groups.members.roleUpdated);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.updateFailed,
        "error"
      );
    }
  }

  async function confirmRemoveMember() {
    if (memberToRemove === null) return;
    const targetId = memberToRemove;
    const isSelf = targetId === currentUser.id;
    await apiFetch(`/groups/${group.id}/members/${targetId}`, {
      method: "DELETE",
    });

    if (isSelf) {
      router.push(`/${locale}/app/groups`);
      router.refresh();
    } else {
      setMembers((prev) => prev.filter((m) => m.id !== targetId));
      toast(dict.common.deleted);
    }
  }

  async function handleRevokeInvite(invId: number) {
    await apiFetch(`/groups/${group.id}/invitations/${invId}`, {
      method: "DELETE",
    });
    setInvitations((prev) => prev.filter((i) => i.id !== invId));
    toast(dict.common.deleted);
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSavedSettings(false);
    try {
      const res = await apiFetch<{ group: GroupSummary }>(
        `/groups/${group.id}`,
        {
          method: "PATCH",
          body: {
            name: editName.trim(),
            key: editKey.trim(),
            description: editDesc.trim() || null,
            color: editColor,
          },
        }
      );
      setGroup(res.group);
      setSavedSettings(true);
      toast(dict.groups.settings.saved);
      router.refresh();
      setTimeout(() => setSavedSettings(false), 2000);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.updateFailed,
        "error"
      );
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleAddLabel(e: FormEvent) {
    e.preventDefault();
    if (!newLabelName.trim()) return;
    try {
      const res = await apiFetch<{ label: Label }>(
        `/groups/${group.id}/labels`,
        {
          method: "POST",
          body: { name: newLabelName.trim(), color: newLabelColor },
        }
      );
      setLabels((prev) => [...prev, res.label]);
      setNewLabelName("");
      toast(dict.groups.settings.labelAdded);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.errorGeneric,
        "error"
      );
    }
  }

  async function handleDeleteLabel(labelId: number) {
    await apiFetch(`/groups/${group.id}/labels/${labelId}`, {
      method: "DELETE",
    });
    setLabels((prev) => prev.filter((l) => l.id !== labelId));
    toast(dict.common.deleted);
  }

  async function executeDeleteGroup() {
    await apiFetch(`/groups/${group.id}`, { method: "DELETE" });
    toast(dict.common.deleted);
    router.push(`/${locale}/app/groups`);
    router.refresh();
  }

  function copyInviteLink(token: string) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    navigator.clipboard?.writeText(`${origin}/${locale}/invite/${token}`);
    setCopiedToken(token);
    toast(dict.groups.members.linkCopied);
    setTimeout(() => setCopiedToken(null), 1800);
  }

  const isRemovingSelf = memberToRemove === currentUser.id;

  return (
    <div className="space-y-5">
      {/* Group Banner Header */}
      <div className="card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-semibold shadow-xs"
              style={{
                backgroundColor: group.color,
                color: getBadgeTextColor(group.color),
              }}
            >
              {group.key}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {group.name}
                </h1>
                <span className="rounded-md border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-foreground-muted">
                  {dict.roles[myRole]}
                </span>
              </div>
              {group.description && (
                <p className="mt-0.5 text-xs text-foreground-muted sm:text-sm">
                  {group.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {members.slice(0, 6).map((m) => (
                <Avatar
                  key={m.id}
                  name={m.name}
                  photo={m.photo}
                  size="sm"
                  className="ring-2 ring-surface"
                />
              ))}
            </div>
            <span className="tabular text-xs font-medium text-foreground-muted">
              {members.length}{" "}
              {locale === "en" && members.length === 1
                ? "member"
                : dict.groups.membersCount}
            </span>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div
          role="tablist"
          className="-mb-1 flex items-center gap-1.5 overflow-x-auto border-t pt-3"
        >
          {(
            [
              { key: "board", label: dict.groups.tabs.board, icon: Columns3 },
              {
                key: "members",
                label: `${dict.groups.tabs.members} (${members.length})`,
                icon: Users,
              },
              ...(canManage
                ? [
                    {
                      key: "settings" as const,
                      label: dict.groups.tabs.settings,
                      icon: Settings,
                    },
                  ]
                : []),
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.key)}
                className={cn(
                  "btn btn-sm whitespace-nowrap",
                  active ? "btn-dark" : "btn-ghost"
                )}
              >
                <Icon className="size-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Group Tasks */}
      {tab === "board" && (
        <TaskWorkspace
          initialTasks={initialTasks}
          groups={allGroups}
          currentUser={currentUser}
          fixedGroup={group}
          members={members}
          labels={labels}
          canEdit={canWriteTasks}
          locale={locale}
          dict={dict}
        />
      )}

      {/* Tab 2: Members & Invitations */}
      {tab === "members" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Members List */}
          <div className="card space-y-4 p-5 lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="section-title">{dict.groups.members.title}</h2>
              {!isOwner && (
                <button
                  type="button"
                  onClick={() => setMemberToRemove(currentUser.id)}
                  className="btn btn-secondary btn-sm text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="size-3.5" />
                  {dict.groups.members.leave}
                </button>
              )}
            </div>

            <div className="divide-y">
              {members.map((m) => {
                const role = (m.role || "member") as GroupRole;
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={m.name} photo={m.photo} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {m.name}
                          {m.id === currentUser.id && (
                            <span className="ml-1.5 text-xs font-normal text-foreground-subtle">
                              ({dict.common.you})
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-foreground-muted">
                          {m.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {canManage && role !== "owner" ? (
                        <>
                          <select
                            value={role}
                            onChange={(e) =>
                              handleChangeRole(m.id, e.target.value as GroupRole)
                            }
                            aria-label={`${m.name} role`}
                            className="select input-sm w-auto"
                          >
                            <option value="admin">{dict.roles.admin}</option>
                            <option value="member">{dict.roles.member}</option>
                            <option value="viewer">{dict.roles.viewer}</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => setMemberToRemove(m.id)}
                            className="btn btn-danger-ghost btn-icon btn-sm"
                            title={dict.groups.members.remove}
                            aria-label={dict.groups.members.remove}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </>
                      ) : (
                        <span className="rounded-md border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground-muted">
                          {dict.roles[role]}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Invite Panel */}
          {canManage && (
            <div className="space-y-5">
              <div className="card space-y-4 p-5">
                <div className="flex items-center gap-2">
                  <UserPlus className="size-4 text-foreground-muted" />
                  <h2 className="section-title">
                    {dict.groups.members.inviteTitle}
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-foreground-muted">
                  {dict.groups.members.inviteSubtitle}
                </p>

                {inviteErr && (
                  <div role="alert" className="alert-error">
                    {inviteErr}
                  </div>
                )}
                {inviteMsg && (
                  <div role="status" className="alert-success">
                    {inviteMsg}
                  </div>
                )}

                <form onSubmit={handleInvite} className="space-y-3">
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder={dict.groups.members.emailPlaceholder}
                    aria-label={dict.auth.email}
                    className="input"
                  />

                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(
                        e.target.value as "admin" | "member" | "viewer"
                      )
                    }
                    aria-label={dict.invitePage.roleLabel}
                    className="select"
                  >
                    <option value="admin">{dict.roles.admin}</option>
                    <option value="member">{dict.roles.member}</option>
                    <option value="viewer">{dict.roles.viewer}</option>
                  </select>

                  <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground-muted">
                    <input
                      type="checkbox"
                      checked={directAdd}
                      onChange={(e) => setDirectAdd(e.target.checked)}
                      className="size-4 rounded accent-brand-500"
                    />
                    <span>{dict.groups.members.directAdd}</span>
                  </label>

                  <button
                    type="submit"
                    disabled={inviting}
                    className="btn btn-primary w-full"
                  >
                    {inviting && <Loader2 className="size-4 animate-spin" />}
                    {inviting
                      ? dict.groups.members.sending
                      : dict.groups.members.sendInvite}
                  </button>
                </form>
              </div>

              {invitations.length > 0 && (
                <div className="card space-y-3 p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                    {dict.groups.members.pendingTitle} ({invitations.length})
                  </h3>
                  <div className="space-y-2">
                    {invitations.map((inv) => (
                      <div
                        key={inv.id}
                        className="space-y-2 rounded-lg border bg-surface-subtle/50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-foreground">
                            {inv.email}
                          </span>
                          <span className="rounded border bg-surface px-1.5 py-0.5 text-[10px] text-foreground-muted">
                            {dict.roles[inv.role]}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => copyInviteLink(inv.token)}
                            className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
                          >
                            {copiedToken === inv.token ? (
                              <>
                                <Check className="size-3 text-emerald-600" />
                                {dict.groups.members.linkCopied}
                              </>
                            ) : (
                              <>
                                <Copy className="size-3" />
                                {dict.groups.members.copyInviteLink}
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevokeInvite(inv.id)}
                            className="text-rose-600 hover:underline dark:text-rose-400"
                          >
                            {dict.groups.members.revoke}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Settings & Labels */}
      {tab === "settings" && canManage && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form onSubmit={handleSaveSettings} className="card space-y-4 p-5">
            <h2 className="section-title">
              {dict.groups.settings.generalTitle}
            </h2>

            <div>
              <label htmlFor={`${uid}-gname`} className="label">
                {dict.groups.createModal.nameLabel}
              </label>
              <input
                id={`${uid}-gname`}
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label htmlFor={`${uid}-gkey`} className="label">
                {dict.groups.createModal.keyLabel}
              </label>
              <input
                id={`${uid}-gkey`}
                type="text"
                required
                maxLength={8}
                value={editKey}
                onChange={(e) =>
                  setEditKey(
                    e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase()
                  )
                }
                className="input font-mono uppercase"
              />
            </div>

            <div>
              <label htmlFor={`${uid}-gdesc`} className="label">
                {dict.groups.createModal.descLabel}
              </label>
              <textarea
                id={`${uid}-gdesc`}
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="textarea resize-none"
              />
            </div>

            <div>
              <span className="label">
                {dict.groups.createModal.colorLabel}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {GROUP_COLORS.map((c) => {
                  const selected = editColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Color ${c}`}
                      aria-pressed={selected}
                      onClick={() => setEditColor(c)}
                      className={cn(
                        "inline-flex size-8 items-center justify-center rounded-lg transition-transform",
                        selected
                          ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface scale-105"
                          : "opacity-85 hover:opacity-100"
                      )}
                      style={{
                        backgroundColor: c,
                        color: getBadgeTextColor(c),
                      }}
                    >
                      {selected && <Check className="size-4" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={savingSettings}
                className="btn btn-primary"
              >
                {savingSettings && <Loader2 className="size-4 animate-spin" />}
                {savingSettings
                  ? dict.groups.settings.saving
                  : dict.groups.settings.saveChanges}
              </button>
              {savedSettings && (
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {dict.groups.settings.saved}
                </span>
              )}
            </div>
          </form>

          <div className="space-y-5">
            <div className="card space-y-4 p-5">
              <div className="flex items-center gap-2">
                <Tag className="size-4 text-foreground-muted" />
                <h2 className="section-title">
                  {dict.groups.settings.labelsTitle}
                </h2>
              </div>

              <form onSubmit={handleAddLabel} className="flex gap-2">
                <input
                  type="text"
                  value={newLabelName}
                  onChange={(e) => setNewLabelName(e.target.value)}
                  placeholder={dict.groups.settings.labelNamePlaceholder}
                  aria-label={dict.groups.settings.labelNamePlaceholder}
                  className="input input-sm flex-1"
                />
                <input
                  type="color"
                  value={newLabelColor}
                  onChange={(e) => setNewLabelColor(e.target.value)}
                  aria-label={dict.groups.createModal.colorLabel}
                  className="h-8 w-10 cursor-pointer rounded-md border bg-surface p-0.5"
                />
                <button type="submit" className="btn btn-dark btn-sm">
                  <Plus className="size-3.5" />
                  {dict.groups.settings.addLabel}
                </button>
              </form>

              <div className="flex flex-wrap gap-2">
                {labels.map((l) => (
                  <span
                    key={l.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: `${l.color}1c`,
                      borderColor: `${l.color}45`,
                      color: l.color,
                    }}
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: l.color }}
                    />
                    <span>{l.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteLabel(l.id)}
                      aria-label={`${dict.common.delete} ${l.name}`}
                      className="ml-0.5 opacity-75 hover:opacity-100"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {isOwner && (
              <div className="card space-y-3 border-rose-200 bg-rose-50/40 p-5 dark:border-rose-900/60 dark:bg-rose-950/20">
                <h2 className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                  {dict.groups.settings.dangerTitle}
                </h2>
                <p className="text-xs leading-relaxed text-foreground-muted">
                  {dict.groups.settings.dangerDesc}
                </p>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteGroup(true)}
                  className="btn btn-danger btn-sm"
                >
                  <Trash2 className="size-3.5" />
                  {dict.groups.settings.deleteGroup}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={memberToRemove !== null}
        onClose={() => setMemberToRemove(null)}
        onConfirm={confirmRemoveMember}
        title={
          isRemovingSelf
            ? dict.groups.members.leaveConfirmTitle
            : dict.groups.members.removeConfirmTitle
        }
        description={
          isRemovingSelf
            ? dict.groups.members.confirmLeave
            : dict.groups.members.confirmRemove
        }
        confirmLabel={
          isRemovingSelf ? dict.groups.members.leave : dict.groups.members.remove
        }
        cancelLabel={dict.common.cancel}
      />

      <ConfirmDialog
        open={confirmDeleteGroup}
        onClose={() => setConfirmDeleteGroup(false)}
        onConfirm={executeDeleteGroup}
        title={dict.groups.settings.deleteConfirmTitle}
        description={dict.groups.settings.confirmDelete}
        confirmLabel={dict.groups.settings.deleteGroup}
        cancelLabel={dict.common.cancel}
      />
    </div>
  );
}
