"use client";

import { useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { enUS, ka } from "date-fns/locale";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn, PRIORITY_COLORS, STATUS_COLORS } from "@/lib/utils";
import { PriorityIcon, StatusIcon } from "@/components/ui/TaskGlyphs";
import type { Locale, Task } from "@/types";
import type { Dictionary } from "@/i18n";

export function TaskCalendarView({
  tasks,
  locale,
  dict,
  onSelectTask,
}: {
  tasks: Task[];
  locale: Locale;
  dict: Dictionary;
  onSelectTask: (task: Task) => void;
}) {
  const [cursor, setCursor] = useState<Date>(() => new Date());
  const [selectedDay, setSelectedDay] = useState<Date>(() => new Date());
  const [expandedDay, setExpandedDay] = useState<Date | null>(null);
  const dfLocale = locale === "ka" ? ka : enUS;

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const tasksWithDates = useMemo(
    () =>
      tasks
        .filter((t) => Boolean(t.due_date))
        .map((t) => ({ task: t, date: parseISO(t.due_date!) })),
    [tasks]
  );

  const selectedDayTasks = useMemo(
    () => tasksWithDates.filter((x) => isSameDay(x.date, selectedDay)),
    [tasksWithDates, selectedDay]
  );

  const expandedDayTasks = useMemo(
    () =>
      expandedDay
        ? tasksWithDates.filter((x) => isSameDay(x.date, expandedDay))
        : [],
    [tasksWithDates, expandedDay]
  );

  return (
    <div className="space-y-4">
      <div className="card overflow-hidden">
        {/* Calendar Header */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-semibold capitalize text-foreground sm:text-base">
            {format(cursor, "LLLL yyyy", { locale: dfLocale })}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCursor((d) => subMonths(d, 1))}
              aria-label={dict.tasks.calendar.prev}
              className="btn btn-secondary btn-icon btn-sm"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCursor(now);
                setSelectedDay(now);
              }}
              className="btn btn-secondary btn-sm"
            >
              {dict.tasks.calendar.today}
            </button>
            <button
              type="button"
              onClick={() => setCursor((d) => addMonths(d, 1))}
              aria-label={dict.tasks.calendar.next}
              className="btn btn-secondary btn-icon btn-sm"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        {/* Weekday Labels */}
        <div className="grid grid-cols-7 border-b bg-surface-subtle/60 text-center text-[11px] font-semibold uppercase tracking-wide text-foreground-subtle">
          {dict.tasks.calendar.weekdays.map((day) => (
            <div key={day} className="py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Desktop Days Grid */}
        <div className="hidden grid-cols-7 divide-x divide-y md:grid">
          {days.map((day) => {
            const dayTasks = tasksWithDates.filter((x) =>
              isSameDay(x.date, day)
            );
            const inMonth = isSameMonth(day, cursor);
            const today = isToday(day);

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "min-h-[112px] p-1.5 sm:p-2 transition-colors",
                  !inMonth && "bg-surface-subtle/40 text-foreground-subtle"
                )}
              >
                <div className="mb-1 flex justify-end">
                  <span
                    className={cn(
                      "tabular inline-flex size-6 items-center justify-center rounded-full text-xs font-medium",
                      today && "bg-brand-400 font-semibold text-brand-foreground"
                    )}
                  >
                    {format(day, "d")}
                  </span>
                </div>

                <div className="space-y-1">
                  {dayTasks.slice(0, 3).map(({ task }) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className={cn(
                        "flex w-full items-center gap-1.5 truncate rounded-md border px-1.5 py-0.5 text-left text-[11px] font-medium transition-opacity hover:opacity-85",
                        task.status === "done"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800 line-through dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : PRIORITY_COLORS[task.priority].badge
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          STATUS_COLORS[task.status].dot
                        )}
                      />
                      <span className="truncate">{task.name}</span>
                    </button>
                  ))}
                  {dayTasks.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setExpandedDay(day)}
                      className="pl-1 text-[11px] font-medium text-foreground-muted hover:text-foreground hover:underline"
                    >
                      +{dayTasks.length - 3} {dict.tasks.calendar.more}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile Compact Date Grid */}
        <div className="grid grid-cols-7 divide-x divide-y md:hidden">
          {days.map((day) => {
            const dayTasks = tasksWithDates.filter((x) =>
              isSameDay(x.date, day)
            );
            const inMonth = isSameMonth(day, cursor);
            const today = isToday(day);
            const selected = isSameDay(day, selectedDay);

            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={cn(
                  "flex min-h-[52px] flex-col items-center justify-between p-1.5 transition-colors",
                  !inMonth && "bg-surface-subtle/40 text-foreground-subtle",
                  selected && "bg-brand-50/70 ring-1 ring-inset ring-brand-500 dark:bg-brand-950/30"
                )}
              >
                <span
                  className={cn(
                    "tabular inline-flex size-6 items-center justify-center rounded-full text-xs font-medium",
                    today && "bg-brand-400 font-semibold text-brand-foreground"
                  )}
                >
                  {format(day, "d")}
                </span>
                <div className="flex h-2 items-center gap-0.5">
                  {dayTasks.slice(0, 3).map(({ task }) => (
                    <span
                      key={task.id}
                      className={cn(
                        "size-1.5 rounded-full",
                        STATUS_COLORS[task.status].dot
                      )}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Expanded Day Panel (when clicking +N more) */}
      {expandedDay && (
        <div className="card hidden overflow-hidden md:block">
          <div className="flex items-center justify-between border-b bg-surface-subtle/60 px-4 py-2.5">
            <h4 className="text-xs font-semibold capitalize text-foreground">
              {format(expandedDay, "EEEE, d MMMM yyyy", { locale: dfLocale })}
            </h4>
            <button
              type="button"
              onClick={() => setExpandedDay(null)}
              aria-label={dict.common.close}
              className="btn btn-ghost btn-icon btn-sm"
            >
              <X className="size-3.5" />
            </button>
          </div>
          <div className="divide-y">
            {expandedDayTasks.map(({ task }) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onSelectTask(task)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-surface-subtle/50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <StatusIcon status={task.status} className="size-4" />
                  <span className="font-mono text-[11px] text-foreground-subtle">
                    {task.code}
                  </span>
                  <span className="truncate text-sm font-medium text-foreground">
                    {task.name}
                  </span>
                </div>
                <PriorityIcon priority={task.priority} className="size-4" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Day Agenda List */}
      <div className="card overflow-hidden md:hidden">
        <div className="border-b bg-surface-subtle/60 px-4 py-2.5">
          <h4 className="text-xs font-semibold capitalize text-foreground">
            {format(selectedDay, "EEEE, d MMMM", { locale: dfLocale })}
          </h4>
        </div>
        {selectedDayTasks.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-foreground-muted">
            {dict.tasks.calendar.noTasksOnDay}
          </p>
        ) : (
          <div className="divide-y">
            {selectedDayTasks.map(({ task }) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onSelectTask(task)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-subtle/50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <StatusIcon status={task.status} className="size-4" />
                  <span className="shrink-0 font-mono text-[11px] text-foreground-subtle">
                    {task.code}
                  </span>
                  <span className="truncate text-sm font-medium text-foreground">
                    {task.name}
                  </span>
                </div>
                <PriorityIcon priority={task.priority} className="size-4" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
