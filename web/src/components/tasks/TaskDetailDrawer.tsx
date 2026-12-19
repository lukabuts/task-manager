"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  Check,
  Copy,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import {
  cn,
  formatActivityMessage,
  formatFullDate,
  PRIORITY_COLORS,
  STATUS_COLORS,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useBodyScrollLock, useEscape } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { PriorityIcon, StatusIcon } from "@/components/ui/TaskGlyphs";
import type {
  Label,
  Locale,
  Task,
  TaskComment,
  TaskPriority,
  TaskStatus,
  TaskSubtask,
  User,
} from "@/types";
import type { Dictionary } from "@/i18n";

export function TaskDetailDrawer({
  taskId,
  initialTask,
  members = [],
  availableLabels = [],
  currentUserId,
  canEdit = true,
  locale,
  dict,
  onClose,
  onTaskUpdated,
  onTaskDeleted,
}: {
  taskId: number | null;
  initialTask?: Task | null;
  members?: User[];
  availableLabels?: Label[];
  currentUserId: number;
  canEdit?: boolean;
  locale: Locale;
  dict: Dictionary;
  onClose: () => void;
  onTaskUpdated: (task: Task) => void;
  onTaskDeleted: (taskId: number) => void;
}) {
  const { toast } = useToast();
  const initialTaskRef = useRef(initialTask);
  initialTaskRef.current = initialTask;

  const [task, setTask] = useState<Task | null>(initialTask || null);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState(initialTask?.name || "");
  const [description, setDescription] = useState(
    initialTask?.description || ""
  );
  const [descDirty, setDescDirty] = useState(false);
  const [savingDesc, setSavingDesc] = useState(false);
  const [newSubtask, setNewSubtask] = useState("");
  const [newComment, setNewComment] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [activeTab, setActiveTab] = useState<"comments" | "activity">(
    "comments"
  );
  const [copied, setCopied] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useBodyScrollLock(Boolean(taskId));
  useEscape(Boolean(taskId) && !confirmDeleteOpen, onClose);

  useEffect(() => {
    if (!taskId) {
      setTask(null);
      return;
    }
    const seed = initialTaskRef.current;
    if (seed && seed.id === taskId) {
      setTask(seed);
      setTitle(seed.name);
      setDescription(seed.description || "");
      setDescDirty(false);
    }
    let cancelled = false;
    setLoading(true);
    setConfirmDeleteOpen(false);
    apiFetch<{ task: Task }>(`/tasks/${taskId}`)
      .then((res) => {
        if (!cancelled) {
          setTask(res.task);
          setTitle(res.task.name);
          setDescription(res.task.description || "");
          setDescDirty(false);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [taskId]);

  if (!taskId) return null;

  async function patchTask(payload: Record<string, unknown>) {
    if (!task || !canEdit) return;
    try {
      const res = await apiFetch<{ task: Task }>(`/tasks/${task.id}`, {
        method: "PATCH",
        body: payload,
      });
      setTask(res.task);
      onTaskUpdated(res.task);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.updateFailed,
        "error"
      );
    }
  }

  async function saveTitle() {
    if (!task || !canEdit) return;
    const clean = title.trim();
    if (!clean || clean === task.name) {
      setTitle(task.name);
      return;
    }
    await patchTask({ name: clean });
  }

  async function saveDescription() {
    if (!task || !canEdit) return;
    setSavingDesc(true);
    try {
      await patchTask({ description });
      setDescDirty(false);
      toast(dict.tasks.drawer.savedDesc);
    } finally {
      setSavingDesc(false);
    }
  }

  async function toggleLabel(labelId: number) {
    if (!task || !canEdit) return;
    const current = (task.labels || []).map((l) => l.id);
    const next = current.includes(labelId)
      ? current.filter((x) => x !== labelId)
      : [...current, labelId];
    await patchTask({ label_ids: next });
  }

  async function addSubtask(e: FormEvent) {
    e.preventDefault();
    if (!task || !canEdit || !newSubtask.trim()) return;
    const res = await apiFetch<{ subtask: TaskSubtask }>(
      `/tasks/${task.id}/subtasks`,
      {
        method: "POST",
        body: { title: newSubtask.trim() },
      }
    );
    const nextSubtasks = [...(task.subtasks || []), res.subtask];
    const updated: Task = {
      ...task,
      subtasks: nextSubtasks,
      subtasks_count: nextSubtasks.length,
    };
    setTask(updated);
    onTaskUpdated(updated);
    setNewSubtask("");
  }

  async function toggleSubtask(subtask: TaskSubtask) {
    if (!task || !canEdit) return;
    const nextCompleted = !subtask.completed;
    const nextSubtasks = (task.subtasks || []).map((s) =>
      s.id === subtask.id ? { ...s, completed: nextCompleted } : s
    );
    const updated: Task = {
      ...task,
      subtasks: nextSubtasks,
      completed_subtasks_count: nextSubtasks.filter((s) => s.completed).length,
    };
    setTask(updated);
    onTaskUpdated(updated);

    await apiFetch(`/tasks/${task.id}/subtasks/${subtask.id}`, {
      method: "PATCH",
      body: { completed: nextCompleted },
    });
  }

  async function deleteSubtask(subtaskId: number) {
    if (!task || !canEdit) return;
    const nextSubtasks = (task.subtasks || []).filter(
      (s) => s.id !== subtaskId
    );
    const updated: Task = {
      ...task,
      subtasks: nextSubtasks,
      subtasks_count: nextSubtasks.length,
      completed_subtasks_count: nextSubtasks.filter((s) => s.completed).length,
    };
    setTask(updated);
    onTaskUpdated(updated);

    await apiFetch(`/tasks/${task.id}/subtasks/${subtaskId}`, {
      method: "DELETE",
    });
  }

  async function submitComment() {
    if (!task || !newComment.trim() || postingComment) return;
    setPostingComment(true);
    try {
      const res = await apiFetch<{ comment: TaskComment }>(
        `/tasks/${task.id}/comments`,
        {
          method: "POST",
          body: { body: newComment.trim() },
        }
      );
      const nextComments = [res.comment, ...(task.comments || [])];
      const updated: Task = {
        ...task,
        comments: nextComments,
        comments_count: nextComments.length,
      };
      setTask(updated);
      onTaskUpdated(updated);
      setNewComment("");
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.errorGeneric,
        "error"
      );
    } finally {
      setPostingComment(false);
    }
  }

  async function postComment(e: FormEvent) {
    e.preventDefault();
    await submitComment();
  }

  async function deleteComment(commentId: number) {
    if (!task) return;
    const nextComments = (task.comments || []).filter(
      (c) => c.id !== commentId
    );
    const updated: Task = {
      ...task,
      comments: nextComments,
      comments_count: nextComments.length,
    };
    setTask(updated);
    onTaskUpdated(updated);

    await apiFetch(`/tasks/${task.id}/comments/${commentId}`, {
      method: "DELETE",
    });
  }

  async function handleDeleteTask() {
    if (!task || !canEdit) return;
    await apiFetch(`/tasks/${task.id}`, { method: "DELETE" });
    toast(dict.common.deleted);
    onTaskDeleted(task.id);
    onClose();
  }

  const subtasks = task?.subtasks || [];
  const subtasksDone = subtasks.filter((s) => s.completed).length;
  const subtaskPct =
    subtasks.length > 0 ? Math.round((subtasksDone / subtasks.length) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/40 backdrop-blur-[2px] animate-fade-in dark:bg-black/60"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={task?.name || dict.tasks.drawer.details}
        className="flex h-full w-full max-w-2xl flex-col border-l bg-surface-elevated shadow-popover animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {task?.group && (
              <span
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: `${task.group.color}1c`,
                  color: task.group.color,
                }}
              >
                {task.group.name}
              </span>
            )}
            <span className="font-mono text-xs font-medium text-foreground-muted">
              {task?.code || `#${taskId}`}
            </span>
            <button
              type="button"
              onClick={() => {
                if (task) {
                  navigator.clipboard?.writeText(task.code);
                  setCopied(true);
                  toast(dict.common.copied);
                  setTimeout(() => setCopied(false), 1500);
                }
              }}
              className="btn btn-ghost btn-sm h-7 px-2 text-[11px]"
            >
              {copied ? (
                <>
                  <Check className="size-3 text-emerald-600" />
                  {dict.tasks.drawer.copied}
                </>
              ) : (
                <>
                  <Copy className="size-3" />
                  {dict.tasks.drawer.copyLink}
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1">
            {canEdit && task && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="btn btn-danger-ghost btn-icon btn-sm"
                title={dict.tasks.drawer.deleteTask}
                aria-label={dict.tasks.drawer.deleteTask}
              >
                <Trash2 className="size-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={dict.common.close}
              className="btn btn-ghost btn-icon btn-sm"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!task ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-foreground-muted" />
          </div>
        ) : (
          <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
            {!canEdit && (
              <div className="rounded-lg border bg-surface-subtle px-3.5 py-2 text-xs text-foreground-muted">
                {dict.tasks.drawer.readOnlyHint}
              </div>
            )}

            {/* Editable Title */}
            <div>
              <input
                type="text"
                disabled={!canEdit}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                }}
                aria-label={dict.tasks.createModal.nameLabel}
                className="-mx-2 w-[calc(100%+1rem)] rounded-lg bg-transparent px-2 py-1 text-lg font-semibold tracking-tight text-foreground outline-none transition-colors hover:bg-surface-subtle/50 focus:bg-surface focus:ring-2 focus:ring-brand-400/40 sm:text-xl"
              />
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border bg-surface-subtle/50 p-4 text-xs sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground-muted">
                  {dict.tasks.drawer.status}
                </span>
                <div className="flex items-center gap-1.5">
                  <StatusIcon status={task.status} className="size-3.5" />
                  <select
                    disabled={!canEdit}
                    value={task.status}
                    onChange={(e) =>
                      patchTask({ status: e.target.value as TaskStatus })
                    }
                    aria-label={dict.tasks.drawer.status}
                    className={cn(
                      "h-7 cursor-pointer rounded-md border px-2 text-xs font-medium outline-none",
                      STATUS_COLORS[task.status].badge
                    )}
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {dict.status[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground-muted">
                  {dict.tasks.drawer.priority}
                </span>
                <div className="flex items-center gap-1.5">
                  <PriorityIcon priority={task.priority} className="size-3.5" />
                  <select
                    disabled={!canEdit}
                    value={task.priority}
                    onChange={(e) =>
                      patchTask({ priority: e.target.value as TaskPriority })
                    }
                    aria-label={dict.tasks.drawer.priority}
                    className={cn(
                      "h-7 cursor-pointer rounded-md border px-2 text-xs font-medium outline-none",
                      PRIORITY_COLORS[task.priority].badge
                    )}
                  >
                    {TASK_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {dict.priority[p]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground-muted">
                  {dict.tasks.drawer.dueDate}
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="date"
                    disabled={!canEdit}
                    value={task.due_date ? task.due_date.slice(0, 10) : ""}
                    onChange={(e) =>
                      patchTask({ due_date: e.target.value || null })
                    }
                    aria-label={dict.tasks.drawer.dueDate}
                    className="input input-sm h-7 w-auto"
                  />
                  {canEdit && task.due_date && (
                    <button
                      type="button"
                      onClick={() => patchTask({ due_date: null })}
                      title={dict.tasks.drawer.clearDate}
                      aria-label={dict.tasks.drawer.clearDate}
                      className="rounded p-1 text-foreground-subtle hover:bg-surface hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>
              </div>

              {task.group_id && members.length > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground-muted">
                    {dict.tasks.drawer.assignee}
                  </span>
                  <select
                    disabled={!canEdit}
                    value={task.assignee_id ? String(task.assignee_id) : ""}
                    onChange={(e) =>
                      patchTask({
                        assignee_id: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                    aria-label={dict.tasks.drawer.assignee}
                    className="select input-sm h-7 max-w-[175px]"
                  >
                    <option value="">{dict.tasks.filters.unassigned}</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {task.creator && (
                <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:border-t sm:pt-2.5">
                  <span className="font-medium text-foreground-muted">
                    {dict.tasks.drawer.createdBy}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-foreground">
                    <Avatar
                      name={task.creator.name}
                      photo={task.creator.photo}
                      size="xs"
                    />
                    <span className="font-medium">{task.creator.name}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Labels */}
            {availableLabels.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {dict.tasks.drawer.labels}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {availableLabels.map((label) => {
                    const active = (task.labels || []).some(
                      (l) => l.id === label.id
                    );
                    return (
                      <button
                        key={label.id}
                        type="button"
                        disabled={!canEdit}
                        aria-pressed={active}
                        onClick={() => toggleLabel(label.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                        style={{
                          borderColor: active ? label.color : undefined,
                          backgroundColor: active
                            ? `${label.color}1c`
                            : undefined,
                          color: active ? label.color : undefined,
                        }}
                      >
                        <span
                          className="size-2 rounded-full"
                          style={{ backgroundColor: label.color }}
                        />
                        <span>{label.name}</span>
                        {active && <Check className="size-3" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Description */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {dict.tasks.drawer.description}
                </h4>
                {descDirty && canEdit && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDescription(task.description || "");
                        setDescDirty(false);
                      }}
                      className="btn btn-ghost btn-sm h-7 px-2 text-xs"
                    >
                      {dict.tasks.drawer.discard}
                    </button>
                    <button
                      type="button"
                      disabled={savingDesc}
                      onClick={saveDescription}
                      className="btn btn-primary btn-sm h-7 px-2.5 text-xs"
                    >
                      {savingDesc && (
                        <Loader2 className="size-3 animate-spin" />
                      )}
                      {dict.tasks.drawer.saveDescription}
                    </button>
                  </div>
                )}
              </div>
              <RichTextEditor
                value={description}
                editable={canEdit}
                onChange={(html) => {
                  setDescription(html);
                  setDescDirty(true);
                }}
                placeholder={dict.tasks.createModal.descriptionPlaceholder}
              />
            </div>

            {/* Subtasks */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="tabular text-xs font-semibold uppercase tracking-wider text-foreground-subtle">
                  {dict.tasks.drawer.subtasks} ({subtasksDone}/{subtasks.length})
                </h4>
                {subtasks.length > 0 && (
                  <span className="tabular text-xs font-semibold text-foreground-muted">
                    {subtaskPct}%
                  </span>
                )}
              </div>

              {subtasks.length > 0 && (
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${subtaskPct}%` }}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                {subtasks.map((st) => (
                  <div
                    key={st.id}
                    className="group flex items-center justify-between gap-2 rounded-lg border bg-surface px-3 py-2 text-sm"
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={st.completed}
                        onChange={() => toggleSubtask(st)}
                        className="size-4 shrink-0 cursor-pointer rounded accent-emerald-600"
                      />
                      <span
                        className={cn(
                          "truncate",
                          st.completed && "line-through text-foreground-muted"
                        )}
                      >
                        {st.title}
                      </span>
                    </label>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => deleteSubtask(st.id)}
                        aria-label={dict.common.delete}
                        className="rounded p-1 text-foreground-subtle transition-opacity hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {canEdit && (
                <form onSubmit={addSubtask} className="flex gap-2">
                  <input
                    type="text"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    placeholder={dict.tasks.drawer.addSubtask}
                    aria-label={dict.tasks.drawer.addSubtask}
                    className="input input-sm flex-1"
                  />
                  <button
                    type="submit"
                    disabled={!newSubtask.trim()}
                    aria-label={dict.tasks.quickAdd}
                    className="btn btn-secondary btn-icon btn-sm"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </form>
              )}
            </div>

            {/* Comments & Activity Tabs */}
            <div className="space-y-4 border-t pt-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={activeTab === "comments"}
                  onClick={() => setActiveTab("comments")}
                  className={cn(
                    "btn btn-sm",
                    activeTab === "comments" ? "btn-dark" : "btn-ghost"
                  )}
                >
                  <MessageSquare className="size-3.5" />
                  <span className="tabular">
                    {dict.tasks.drawer.comments} ({task.comments?.length ?? 0})
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={activeTab === "activity"}
                  onClick={() => setActiveTab("activity")}
                  className={cn(
                    "btn btn-sm",
                    activeTab === "activity" ? "btn-dark" : "btn-ghost"
                  )}
                >
                  <Activity className="size-3.5" />
                  <span className="tabular">
                    {dict.tasks.drawer.activity} ({task.activities?.length ?? 0})
                  </span>
                </button>
                {loading && (
                  <Loader2 className="ml-auto size-3.5 animate-spin text-foreground-subtle" />
                )}
              </div>

              {activeTab === "comments" ? (
                <div className="space-y-4">
                  <form onSubmit={postComment} className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                            e.preventDefault();
                            submitComment();
                          }
                        }}
                        placeholder={dict.tasks.drawer.commentPlaceholder}
                        aria-label={dict.tasks.drawer.commentPlaceholder}
                        className="input flex-1"
                      />
                      <button
                        type="submit"
                        disabled={postingComment || !newComment.trim()}
                        className="btn btn-primary h-10 shrink-0"
                      >
                        {postingComment ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Send className="size-3.5" />
                        )}
                        {dict.tasks.drawer.postComment}
                      </button>
                    </div>
                    <p className="text-[11px] text-foreground-subtle">
                      {dict.tasks.drawer.commentHint}
                    </p>
                  </form>

                  {(task.comments || []).length === 0 ? (
                    <p className="py-4 text-center text-xs text-foreground-muted">
                      {dict.tasks.drawer.noComments}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {(task.comments || []).map((c) => (
                        <div
                          key={c.id}
                          className="space-y-1.5 rounded-xl border bg-surface-subtle/50 p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <Avatar
                                name={c.user?.name}
                                photo={c.user?.photo}
                                size="xs"
                              />
                              <span className="truncate text-xs font-semibold text-foreground">
                                {c.user?.name}
                              </span>
                              <span className="shrink-0 text-[11px] text-foreground-subtle">
                                {formatFullDate(c.created_at, locale)}
                              </span>
                            </div>
                            {c.user_id === currentUserId && (
                              <button
                                type="button"
                                onClick={() => deleteComment(c.id)}
                                aria-label={dict.common.delete}
                                className="rounded p-1 text-foreground-subtle hover:text-rose-600"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="whitespace-pre-wrap text-sm text-foreground">
                            {c.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {(task.activities || []).length === 0 ? (
                    <p className="py-4 text-center text-xs text-foreground-muted">
                      {dict.tasks.drawer.noActivity}
                    </p>
                  ) : (
                    (task.activities || []).map((act) => (
                      <div
                        key={act.id}
                        className="flex items-start gap-2.5 text-xs text-foreground-muted"
                      >
                        <Avatar
                          name={act.user?.name}
                          photo={act.user?.photo}
                          size="xs"
                        />
                        <div className="flex-1">
                          <span className="font-medium text-foreground">
                            {act.user?.name || dict.activity.system}
                          </span>{" "}
                          <span>{formatActivityMessage(act, dict)}</span>
                          <div className="mt-0.5 text-[11px] text-foreground-subtle">
                            {formatFullDate(act.created_at, locale)}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteTask}
        title={dict.tasks.drawer.deleteConfirmTitle}
        description={dict.tasks.drawer.deleteConfirmDesc}
        confirmLabel={dict.common.delete}
        cancelLabel={dict.common.cancel}
      />
    </div>
  );
}
