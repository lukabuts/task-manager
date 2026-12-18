"use client";

import { useState, type FormEvent } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Calendar,
  CheckSquare,
  MessageSquare,
  Plus,
} from "lucide-react";
import {
  cn,
  formatDueDate,
  TASK_STATUSES,
} from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { PriorityIcon, StatusIcon } from "@/components/ui/TaskGlyphs";
import type { Locale, Task, TaskStatus } from "@/types";
import type { Dictionary } from "@/i18n";

function TaskCardContent({
  task,
  locale,
  dict,
  isOverlay = false,
}: {
  task: Task;
  locale: Locale;
  dict: Dictionary;
  isOverlay?: boolean;
}) {
  const due = formatDueDate(task.due_date, locale, {
    today: dict.tasks.today,
    tomorrow: dict.tasks.tomorrow,
  });

  return (
    <div
      className={cn(
        "select-none rounded-xl border bg-surface p-3.5 shadow-xs transition-colors hover:border-border-strong",
        isOverlay && "shadow-lift ring-2 ring-brand-500/40"
      )}
    >
      {/* Top Row: Group dot + Code + Priority */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {task.group && (
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: task.group.color }}
            />
          )}
          <span className="truncate font-mono text-[11px] font-medium text-foreground-subtle">
            {task.code}
          </span>
        </div>
        <span title={dict.priority[task.priority]}>
          <PriorityIcon priority={task.priority} className="size-3.5" />
        </span>
      </div>

      {/* Title */}
      <p
        className={cn(
          "line-clamp-2 text-[13px] font-medium leading-snug text-foreground",
          task.status === "done" && "line-through text-foreground-muted"
        )}
      >
        {task.name}
      </p>

      {/* Labels */}
      {task.labels && task.labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.labels.slice(0, 3).map((label) => (
            <span
              key={label.id}
              className="rounded px-1.5 py-0.5 text-[10px] font-medium"
              style={{
                backgroundColor: `${label.color}1c`,
                color: label.color,
              }}
            >
              {label.name}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-foreground-muted">
        <div className="flex flex-wrap items-center gap-2.5 tabular">
          {due && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5",
                due.isOverdue && task.status !== "done"
                  ? "bg-rose-50 font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                  : due.isSoon && task.status !== "done"
                  ? "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                  : ""
              )}
            >
              <Calendar className="size-3" />
              {due.text}
            </span>
          )}
          {task.subtasks_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="size-3" />
              {task.completed_subtasks_count}/{task.subtasks_count}
            </span>
          )}
          {task.comments_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="size-3" />
              {task.comments_count}
            </span>
          )}
        </div>

        {task.assignee && (
          <Avatar
            name={task.assignee.name}
            photo={task.assignee.photo}
            size="xs"
          />
        )}
      </div>
    </div>
  );
}

function SortableTaskCard({
  task,
  locale,
  dict,
  canEdit,
  onSelect,
}: {
  task: Task;
  locale: Locale;
  dict: Dictionary;
  canEdit: boolean;
  onSelect: (task: Task) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `task-${task.id}`,
    data: { task },
    disabled: !canEdit,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onSelect(task)}
      className="cursor-pointer touch-manipulation rounded-xl"
    >
      <TaskCardContent task={task} locale={locale} dict={dict} />
    </div>
  );
}

function KanbanColumn({
  status,
  tasks,
  locale,
  dict,
  canEdit,
  onSelectTask,
  onQuickCreate,
}: {
  status: TaskStatus;
  tasks: Task[];
  locale: Locale;
  dict: Dictionary;
  canEdit: boolean;
  onSelectTask: (task: Task) => void;
  onQuickCreate: (status: TaskStatus, title: string) => Promise<void>;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `col-${status}`,
    data: { status },
  });

  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleQuickSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    try {
      await onQuickCreate(status, clean);
      setTitle("");
      setAdding(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[286px] shrink-0 snap-start flex-col rounded-xl border bg-surface-subtle/70 p-2.5 transition-colors 2xl:w-auto 2xl:min-w-0",
        isOver && "ring-2 ring-brand-500/60 bg-brand-50/40 dark:bg-brand-950/20"
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between gap-2 px-1 pb-2.5 pt-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <StatusIcon status={status} className="size-3.5" />
          <h3 className="truncate text-xs font-semibold text-foreground">
            {dict.status[status]}
          </h3>
          <span className="tabular text-[11px] font-medium text-foreground-subtle">
            {tasks.length}
          </span>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            title={dict.tasks.quickAdd}
            aria-label={`${dict.tasks.quickAdd} (${dict.status[status]})`}
            className="rounded-md p-1 text-foreground-subtle transition-colors hover:bg-surface hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        )}
      </div>

      {/* Quick Inline Add */}
      {adding && canEdit && (
        <form onSubmit={handleQuickSubmit} className="mb-2.5">
          <input
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => {
              if (!title.trim()) setAdding(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setTitle("");
                setAdding(false);
              }
            }}
            placeholder={dict.tasks.quickAddPlaceholder}
            className="input input-sm"
          />
        </form>
      )}

      {/* Cards Stack */}
      <SortableContext
        items={tasks.map((t) => `task-${t.id}`)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex-1 space-y-2 min-h-[140px]">
          {tasks.length === 0 && !adding ? (
            <div className="flex h-28 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed text-xs text-foreground-subtle">
              <span>{dict.tasks.kanban.emptyColumn}</span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-muted hover:text-foreground"
                >
                  <Plus className="size-3" />
                  {dict.tasks.kanban.addCard}
                </button>
              )}
            </div>
          ) : (
            tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                locale={locale}
                dict={dict}
                canEdit={canEdit}
                onSelect={onSelectTask}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function KanbanBoard({
  tasks,
  locale,
  dict,
  canEdit,
  onSelectTask,
  onMoveTask,
  onQuickCreate,
}: {
  tasks: Task[];
  locale: Locale;
  dict: Dictionary;
  canEdit: boolean;
  onSelectTask: (task: Task) => void;
  onMoveTask: (taskId: number, targetStatus: TaskStatus) => void;
  onQuickCreate: (status: TaskStatus, title: string) => Promise<void>;
}) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragStart(event: DragStartEvent) {
    const task = event.active.data.current?.task as Task | undefined;
    if (task) setActiveTask(task);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedTask = active.data.current?.task as Task | undefined;
    if (!draggedTask) return;

    let targetStatus: TaskStatus | null = null;
    const overId = String(over.id);

    if (overId.startsWith("col-")) {
      targetStatus = overId.replace("col-", "") as TaskStatus;
    } else if (overId.startsWith("task-")) {
      const overTask = over.data.current?.task as Task | undefined;
      if (overTask) targetStatus = overTask.status;
    }

    if (targetStatus && targetStatus !== draggedTask.status) {
      onMoveTask(draggedTask.id, targetStatus);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-4 2xl:grid 2xl:grid-cols-5">
        {TASK_STATUSES.map((status) => {
          const colTasks = tasks
            .filter((t) => t.status === status)
            .sort((a, b) => a.position - b.position);
          return (
            <KanbanColumn
              key={status}
              status={status}
              tasks={colTasks}
              locale={locale}
              dict={dict}
              canEdit={canEdit}
              onSelectTask={onSelectTask}
              onQuickCreate={onQuickCreate}
            />
          );
        })}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="w-[270px]">
            <TaskCardContent
              task={activeTask}
              locale={locale}
              dict={dict}
              isOverlay
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
