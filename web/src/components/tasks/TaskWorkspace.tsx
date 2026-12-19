"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  Columns3,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { isPast, isToday, parseISO } from "date-fns";
import { apiFetch, ApiError } from "@/lib/client-api";
import { cn, TASK_PRIORITIES, TASK_STATUSES } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import { KanbanBoard } from "@/components/tasks/KanbanBoard";
import { TaskListView } from "@/components/tasks/TaskListView";
import { TaskCalendarView } from "@/components/tasks/TaskCalendarView";
import { TaskDetailDrawer } from "@/components/tasks/TaskDetailDrawer";
import { CreateTaskModal } from "@/components/tasks/CreateTaskModal";
import type {
  GroupSummary,
  Label,
  Locale,
  Task,
  TaskPriority,
  TaskStatus,
  User,
} from "@/types";
import type { Dictionary } from "@/i18n";

export function TaskWorkspace({
  initialTasks,
  groups,
  currentUser,
  fixedGroup = null,
  members = [],
  labels = [],
  canEdit = true,
  locale,
  dict,
  title,
  subtitle,
}: {
  initialTasks: Task[];
  groups: GroupSummary[];
  currentUser: User;
  fixedGroup?: GroupSummary | null;
  members?: User[];
  labels?: Label[];
  canEdit?: boolean;
  locale: Locale;
  dict: Dictionary;
  title?: string;
  subtitle?: string;
}) {
  const { toast } = useToast();

  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [view, setView] = useState<"board" | "list" | "calendar">("board");
  const [scope, setScope] = useState<"all" | "assigned" | "personal">("all");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "">("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (!fixedGroup) {
        if (scope === "personal" && t.group_id !== null) return false;
        if (
          scope === "assigned" &&
          t.assignee_id !== currentUser.id &&
          !(t.group_id === null && t.user_id === currentUser.id)
        ) {
          return false;
        }
      }
      if (q) {
        const hay = `${t.name} ${t.code} ${t.group?.name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (priorityFilter && t.priority !== priorityFilter) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (assigneeFilter) {
        if (assigneeFilter === "unassigned" && t.assignee_id !== null)
          return false;
        if (
          assigneeFilter !== "unassigned" &&
          String(t.assignee_id) !== assigneeFilter
        )
          return false;
      }
      if (overdueOnly) {
        if (t.status === "done" || !t.due_date) return false;
        const d = parseISO(t.due_date);
        if (!isPast(d) || isToday(d)) return false;
      }
      return true;
    });
  }, [
    tasks,
    fixedGroup,
    scope,
    currentUser.id,
    search,
    priorityFilter,
    statusFilter,
    assigneeFilter,
    overdueOnly,
  ]);

  const activeAdvancedFilterCount = [
    priorityFilter,
    statusFilter,
    assigneeFilter,
    overdueOnly ? "1" : "",
  ].filter(Boolean).length;

  const hasFilters = Boolean(search || activeAdvancedFilterCount > 0);

  function clearAllFilters() {
    setSearch("");
    setPriorityFilter("");
    setStatusFilter("");
    setAssigneeFilter("");
    setOverdueOnly(false);
  }

  function handleMoveTask(taskId: number, targetStatus: TaskStatus) {
    if (!canEdit) return;
    const prevTasks = tasks;
    const targetColTasks = tasks.filter(
      (t) => t.status === targetStatus && t.id !== taskId
    );
    const nextPos = targetColTasks.length;

    setTasks((curr) =>
      curr.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: targetStatus,
              position: nextPos,
              completed: targetStatus === "done",
            }
          : t
      )
    );

    apiFetch("/tasks/reorder", {
      method: "POST",
      body: {
        items: [{ id: taskId, status: targetStatus, position: nextPos }],
      },
    }).catch(() => {
      setTasks(prevTasks);
      toast(dict.common.updateFailed, "error");
    });
  }

  function handleInlineUpdate(
    taskId: number,
    patch: Partial<Pick<Task, "status" | "priority">>
  ) {
    if (!canEdit) return;
    const prevTasks = tasks;
    setTasks((curr) =>
      curr.map((t) =>
        t.id === taskId
          ? {
              ...t,
              ...patch,
              completed:
                patch.status !== undefined
                  ? patch.status === "done"
                  : t.completed,
            }
          : t
      )
    );

    apiFetch<{ task: Task }>(`/tasks/${taskId}`, {
      method: "PATCH",
      body: patch,
    })
      .then((res) => {
        setTasks((curr) =>
          curr.map((t) => (t.id === taskId ? res.task : t))
        );
      })
      .catch(() => {
        setTasks(prevTasks);
        toast(dict.common.updateFailed, "error");
      });
  }

  async function handleQuickCreate(status: TaskStatus, taskName: string) {
    if (!canEdit) return;
    try {
      const res = await apiFetch<{ task: Task }>("/tasks", {
        method: "POST",
        body: {
          name: taskName,
          status,
          priority: "medium",
          group_id: fixedGroup ? fixedGroup.id : null,
        },
      });
      setTasks((curr) => [res.task, ...curr]);
      toast(dict.common.taskCreated);
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.errorGeneric,
        "error"
      );
      throw err;
    }
  }

  async function handleBulkAction(
    taskIds: number[],
    action: "status" | "priority" | "delete",
    value?: string
  ) {
    if (!canEdit) return;
    const prevTasks = tasks;
    if (action === "delete") {
      setTasks((curr) => curr.filter((t) => !taskIds.includes(t.id)));
    } else if (action === "status" && value) {
      setTasks((curr) =>
        curr.map((t) =>
          taskIds.includes(t.id)
            ? { ...t, status: value as TaskStatus, completed: value === "done" }
            : t
        )
      );
    } else if (action === "priority" && value) {
      setTasks((curr) =>
        curr.map((t) =>
          taskIds.includes(t.id)
            ? { ...t, priority: value as TaskPriority }
            : t
        )
      );
    }

    try {
      await apiFetch("/tasks/bulk", {
        method: "POST",
        body: { task_ids: taskIds, action, value },
      });
      toast(action === "delete" ? dict.common.deleted : dict.common.saved);
    } catch {
      setTasks(prevTasks);
      toast(dict.common.updateFailed, "error");
    }
  }

  const filterControls = (
    <>
      <select
        value={priorityFilter}
        onChange={(e) =>
          setPriorityFilter(e.target.value as TaskPriority | "")
        }
        aria-label={dict.tasks.filters.priority}
        className="select input-sm w-full md:w-auto"
      >
        <option value="">{dict.tasks.filters.allPriorities}</option>
        {TASK_PRIORITIES.map((p) => (
          <option key={p} value={p}>
            {dict.priority[p]}
          </option>
        ))}
      </select>

      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "")}
        aria-label={dict.tasks.filters.status}
        className="select input-sm w-full md:w-auto"
      >
        <option value="">{dict.tasks.filters.allStatuses}</option>
        {TASK_STATUSES.map((s) => (
          <option key={s} value={s}>
            {dict.status[s]}
          </option>
        ))}
      </select>

      {members.length > 0 && (
        <select
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          aria-label={dict.tasks.filters.assignee}
          className="select input-sm w-full md:w-auto"
        >
          <option value="">{dict.tasks.filters.allAssignees}</option>
          <option value="unassigned">{dict.tasks.filters.unassigned}</option>
          {members.map((m) => (
            <option key={m.id} value={String(m.id)}>
              {m.name}
            </option>
          ))}
        </select>
      )}

      <button
        type="button"
        aria-pressed={overdueOnly}
        onClick={() => setOverdueOnly((v) => !v)}
        className={cn(
          "btn btn-sm justify-center md:w-auto",
          overdueOnly
            ? "border border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
            : "btn-secondary"
        )}
      >
        {dict.tasks.filters.overdueOnly}
      </button>
    </>
  );

  return (
    <div className="space-y-4">
      {/* Header + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {title && (
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {title}
              </h1>
              <span className="tabular rounded-md border bg-surface px-2 py-0.5 text-xs font-medium text-foreground-muted">
                {hasFilters
                  ? `${filteredTasks.length}/${tasks.length}`
                  : filteredTasks.length}
              </span>
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs text-foreground-muted sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex h-9 items-center rounded-lg border bg-surface p-0.5 text-xs font-medium shadow-xs"
          >
            {(
              [
                { key: "board", label: dict.tasks.views.board, icon: Columns3 },
                { key: "list", label: dict.tasks.views.list, icon: List },
                {
                  key: "calendar",
                  label: dict.tasks.views.calendar,
                  icon: CalendarIcon,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = view === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setView(tab.key)}
                  className={cn(
                    "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 transition-colors",
                    active
                      ? "bg-foreground text-surface"
                      : "text-foreground-muted hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn btn-primary btn-sm"
            >
              <Plus className="size-3.5" />
              {dict.nav.newTask}
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card space-y-2.5 p-2.5 sm:p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtle" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.tasks.filters.search}
              aria-label={dict.tasks.filters.search}
              className="input input-sm pl-8"
            />
          </div>

          {!fixedGroup && (
            <div
              role="group"
              aria-label="Task scope"
              className="inline-flex h-8 items-center rounded-md border bg-surface-subtle p-0.5 text-xs font-medium"
            >
              {(["all", "assigned", "personal"] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  aria-pressed={scope === sc}
                  onClick={() => setScope(sc)}
                  className={cn(
                    "h-full rounded px-2.5 transition-colors whitespace-nowrap",
                    scope === sc
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-foreground-muted hover:text-foreground"
                  )}
                >
                  {dict.tasks.scopes[sc]}
                </button>
              ))}
            </div>
          )}

          {/* Desktop inline filters */}
          <div className="hidden items-center gap-2 md:flex">
            {filterControls}
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn btn-ghost btn-sm"
              >
                <X className="size-3.5" />
                {dict.tasks.filters.clear}
              </button>
            )}
          </div>

          {/* Mobile filter drawer toggle */}
          <button
            type="button"
            aria-expanded={mobileFiltersOpen}
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className={cn(
              "btn btn-sm md:hidden",
              mobileFiltersOpen || activeAdvancedFilterCount > 0
                ? "btn-dark"
                : "btn-secondary"
            )}
          >
            <SlidersHorizontal className="size-3.5" />
            <span>{dict.tasks.filters.filtersBtn}</span>
            {activeAdvancedFilterCount > 0 && (
              <span className="tabular rounded-full bg-brand-400 px-1.5 text-[10px] font-semibold text-brand-foreground">
                {activeAdvancedFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Mobile expanded filters */}
        {mobileFiltersOpen && (
          <div className="grid grid-cols-2 gap-2 border-t pt-2.5 md:hidden">
            {filterControls}
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn btn-ghost btn-sm col-span-2"
              >
                <X className="size-3.5" />
                {dict.tasks.filters.clear}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main View Canvas */}
      {filteredTasks.length === 0 && view !== "board" ? (
        <div className="card space-y-3 border-dashed p-12 text-center">
          <p className="text-sm font-semibold text-foreground">
            {dict.tasks.emptyTitle}
          </p>
          <p className="text-xs text-foreground-muted">
            {dict.tasks.emptySubtitle}
          </p>
          <div className="flex justify-center gap-2 pt-1">
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn btn-secondary btn-sm"
              >
                {dict.tasks.filters.clear}
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="btn btn-primary btn-sm"
              >
                <Plus className="size-3.5" />
                {dict.nav.newTask}
              </button>
            )}
          </div>
        </div>
      ) : view === "board" ? (
        <KanbanBoard
          tasks={filteredTasks}
          locale={locale}
          dict={dict}
          canEdit={canEdit}
          onSelectTask={setSelectedTask}
          onMoveTask={handleMoveTask}
          onQuickCreate={handleQuickCreate}
        />
      ) : view === "list" ? (
        <TaskListView
          tasks={filteredTasks}
          locale={locale}
          dict={dict}
          canEdit={canEdit}
          onSelectTask={setSelectedTask}
          onInlineUpdate={handleInlineUpdate}
          onBulkAction={handleBulkAction}
        />
      ) : (
        <TaskCalendarView
          tasks={filteredTasks}
          locale={locale}
          dict={dict}
          onSelectTask={setSelectedTask}
        />
      )}

      {/* Task Detail Slide-Over */}
      <TaskDetailDrawer
        taskId={selectedTask?.id ?? null}
        initialTask={selectedTask}
        members={members}
        availableLabels={labels}
        currentUserId={currentUser.id}
        canEdit={canEdit}
        locale={locale}
        dict={dict}
        onClose={() => setSelectedTask(null)}
        onTaskUpdated={(updated) => {
          setTasks((curr) =>
            curr.map((t) => (t.id === updated.id ? updated : t))
          );
          setSelectedTask(updated);
        }}
        onTaskDeleted={(deletedId) => {
          setTasks((curr) => curr.filter((t) => t.id !== deletedId));
          setSelectedTask(null);
        }}
      />

      {/* Create Task Modal */}
      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        groups={groups}
        defaultGroupId={fixedGroup?.id ?? null}
        groupMembers={members}
        groupLabels={labels}
        dict={dict}
        onCreated={(created) => {
          setTasks((curr) => [created, ...curr]);
        }}
      />
    </div>
  );
}
