"use client";

import { useState } from "react";
import {
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  MessageSquare,
  Trash2,
  X,
} from "lucide-react";
import {
  cn,
  formatDueDate,
  PRIORITY_COLORS,
  STATUS_COLORS,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PriorityIcon, StatusIcon } from "@/components/ui/TaskGlyphs";
import type { Locale, Task, TaskPriority, TaskStatus } from "@/types";
import type { Dictionary } from "@/i18n";

export function TaskListView({
  tasks,
  locale,
  dict,
  canEdit,
  onSelectTask,
  onInlineUpdate,
  onBulkAction,
}: {
  tasks: Task[];
  locale: Locale;
  dict: Dictionary;
  canEdit: boolean;
  onSelectTask: (task: Task) => void;
  onInlineUpdate: (
    taskId: number,
    patch: Partial<Pick<Task, "status" | "priority">>
  ) => void;
  onBulkAction: (
    taskIds: number[],
    action: "status" | "priority" | "delete",
    value?: string
  ) => Promise<void>;
}) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [collapsed, setCollapsed] = useState<Partial<Record<TaskStatus, boolean>>>(
    {}
  );
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  function toggleOne(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleSection(groupTaskIds: number[]) {
    const allSelected = groupTaskIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !groupTaskIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...groupTaskIds])));
    }
  }

  async function runBulk(
    action: "status" | "priority" | "delete",
    value?: string
  ) {
    if (selectedIds.length === 0) return;
    await onBulkAction(selectedIds, action, value);
    setSelectedIds([]);
  }

  return (
    <div className="space-y-3.5">
      {TASK_STATUSES.map((status) => {
        const groupTasks = tasks.filter((t) => t.status === status);
        if (groupTasks.length === 0) return null;

        const isCollapsed = Boolean(collapsed[status]);
        const groupIds = groupTasks.map((t) => t.id);
        const allSectionSelected = groupIds.every((id) =>
          selectedIds.includes(id)
        );

        return (
          <section key={status} className="card overflow-hidden">
            {/* Section Header */}
            <div className="flex items-center justify-between border-b bg-surface-subtle/60 px-3.5 py-2.5 sm:px-4">
              <div className="flex items-center gap-2.5">
                {canEdit && (
                  <input
                    type="checkbox"
                    checked={allSectionSelected}
                    onChange={() => toggleSection(groupIds)}
                    aria-label={`${dict.tasks.list.selectAll} (${dict.status[status]})`}
                    className="size-4 cursor-pointer rounded border-border accent-brand-500"
                  />
                )}
                <button
                  type="button"
                  onClick={() =>
                    setCollapsed((prev) => ({
                      ...prev,
                      [status]: !prev[status],
                    }))
                  }
                  aria-expanded={!isCollapsed}
                  className="inline-flex items-center gap-2 text-left"
                >
                  {isCollapsed ? (
                    <ChevronRight className="size-3.5 text-foreground-subtle" />
                  ) : (
                    <ChevronDown className="size-3.5 text-foreground-subtle" />
                  )}
                  <StatusIcon status={status} className="size-3.5" />
                  <h3 className="text-xs font-semibold text-foreground">
                    {dict.status[status]}
                  </h3>
                  <span className="tabular text-[11px] font-medium text-foreground-subtle">
                    {groupTasks.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Rows */}
            {!isCollapsed && (
              <div className="divide-y">
                {groupTasks.map((task) => {
                  const due = formatDueDate(task.due_date, locale, {
                    today: dict.tasks.today,
                    tomorrow: dict.tasks.tomorrow,
                  });
                  const checked = selectedIds.includes(task.id);

                  return (
                    <div
                      key={task.id}
                      className={cn(
                        "flex flex-col gap-2 px-3.5 py-2.5 transition-colors hover:bg-surface-subtle/50 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-4",
                        checked && "bg-brand-50/60 dark:bg-brand-950/20"
                      )}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        {canEdit && (
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOne(task.id)}
                            aria-label={`Select ${task.name}`}
                            className="size-4 shrink-0 cursor-pointer rounded border-border accent-brand-500"
                          />
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectTask(task)}
                          className="group flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span className="shrink-0 font-mono text-[11px] text-foreground-subtle">
                            {task.code}
                          </span>
                          <span
                            className={cn(
                              "truncate text-sm font-medium text-foreground transition-colors group-hover:underline",
                              task.status === "done" &&
                                "line-through text-foreground-muted"
                            )}
                          >
                            {task.name}
                          </span>
                          {task.labels &&
                            task.labels.slice(0, 2).map((l) => (
                              <span
                                key={l.id}
                                className="hidden shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium md:inline-block"
                                style={{
                                  backgroundColor: `${l.color}1c`,
                                  color: l.color,
                                }}
                              >
                                {l.name}
                              </span>
                            ))}
                        </button>
                      </div>

                      {/* Inline Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pl-6 text-xs sm:shrink-0 sm:justify-end sm:pl-0">
                        <div className="flex items-center gap-2.5 tabular text-foreground-muted">
                          {task.subtasks_count > 0 && (
                            <span className="hidden items-center gap-1 lg:inline-flex">
                              <CheckSquare className="size-3.5" />
                              {task.completed_subtasks_count}/{task.subtasks_count}
                            </span>
                          )}
                          {task.comments_count > 0 && (
                            <span className="hidden items-center gap-1 lg:inline-flex">
                              <MessageSquare className="size-3.5" />
                              {task.comments_count}
                            </span>
                          )}

                          {due && (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px]",
                                due.isOverdue && task.status !== "done"
                                  ? "bg-rose-50 font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                  : "text-foreground-muted"
                              )}
                            >
                              <Calendar className="size-3" />
                              {due.text}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="hidden sm:inline-flex">
                            <PriorityIcon
                              priority={task.priority}
                              className="size-3.5"
                            />
                          </span>
                          <select
                            disabled={!canEdit}
                            value={task.priority}
                            onChange={(e) =>
                              onInlineUpdate(task.id, {
                                priority: e.target.value as TaskPriority,
                              })
                            }
                            aria-label={dict.tasks.list.columns.priority}
                            className={cn(
                              "h-7 cursor-pointer rounded-md border px-2 text-[11px] font-medium outline-none disabled:cursor-default",
                              PRIORITY_COLORS[task.priority].badge
                            )}
                          >
                            {TASK_PRIORITIES.map((p) => (
                              <option key={p} value={p}>
                                {dict.priority[p]}
                              </option>
                            ))}
                          </select>

                          <select
                            disabled={!canEdit}
                            value={task.status}
                            onChange={(e) =>
                              onInlineUpdate(task.id, {
                                status: e.target.value as TaskStatus,
                              })
                            }
                            aria-label={dict.tasks.list.columns.status}
                            className={cn(
                              "h-7 cursor-pointer rounded-md border px-2 text-[11px] font-medium outline-none disabled:cursor-default",
                              STATUS_COLORS[task.status].badge
                            )}
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {dict.status[s]}
                              </option>
                            ))}
                          </select>

                          {task.assignee ? (
                            <Avatar
                              name={task.assignee.name}
                              photo={task.assignee.photo}
                              size="xs"
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="inline-block size-5 shrink-0 rounded-full border border-dashed"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && canEdit && (
        <div className="fixed bottom-20 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-2 rounded-xl border bg-surface-elevated px-3.5 py-2 shadow-popover animate-scale-in lg:bottom-5">
          <span className="tabular border-r pr-2.5 text-xs font-semibold text-foreground">
            {selectedIds.length} {dict.tasks.bulk.selected}
          </span>

          <select
            value=""
            onChange={(e) => {
              if (e.target.value) runBulk("status", e.target.value);
            }}
            aria-label={dict.tasks.bulk.setStatus}
            className="select input-sm w-auto"
          >
            <option value="" disabled>
              {dict.tasks.bulk.setStatus}...
            </option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {dict.status[s]}
              </option>
            ))}
          </select>

          <select
            value=""
            onChange={(e) => {
              if (e.target.value) runBulk("priority", e.target.value);
            }}
            aria-label={dict.tasks.bulk.setPriority}
            className="select input-sm w-auto"
          >
            <option value="" disabled>
              {dict.tasks.bulk.setPriority}...
            </option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {dict.priority[p]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setConfirmBulkDelete(true)}
            className="btn btn-danger btn-sm"
          >
            <Trash2 className="size-3.5" />
            {dict.tasks.bulk.delete}
          </button>

          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="btn btn-ghost btn-icon btn-sm"
            aria-label={dict.tasks.bulk.clear}
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
        onConfirm={() => runBulk("delete")}
        title={dict.tasks.bulk.confirmDeleteTitle}
        description={dict.tasks.bulk.confirmDeleteDesc}
        confirmLabel={dict.tasks.bulk.delete}
        cancelLabel={dict.common.cancel}
      />
    </div>
  );
}
