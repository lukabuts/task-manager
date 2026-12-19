"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { useToast } from "@/components/ui/Toast";
import type {
  GroupSummary,
  Label,
  Task,
  TaskPriority,
  TaskStatus,
  User,
} from "@/types";
import type { Dictionary } from "@/i18n";

export function CreateTaskModal({
  open,
  onClose,
  onCreated,
  groups,
  defaultGroupId = null,
  defaultStatus = "todo",
  groupMembers,
  groupLabels,
  dict,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (task: Task) => void;
  groups: GroupSummary[];
  defaultGroupId?: number | null;
  defaultStatus?: TaskStatus;
  groupMembers?: User[];
  groupLabels?: Label[];
  dict: Dictionary;
}) {
  const formId = useId();
  const uid = useId();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [groupId, setGroupId] = useState<string>(
    defaultGroupId ? String(defaultGroupId) : ""
  );
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [selectedLabels, setSelectedLabels] = useState<number[]>([]);
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [subtaskInput, setSubtaskInput] = useState("");
  const [members, setMembers] = useState<User[]>(groupMembers || []);
  const [labels, setLabels] = useState<Label[]>(groupLabels || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setGroupId(defaultGroupId ? String(defaultGroupId) : "");
      setStatus(defaultStatus);
      setMembers(groupMembers || []);
      setLabels(groupLabels || []);
      setAssigneeId("");
      setSelectedLabels([]);
      setError(null);
    }
  }, [open, defaultGroupId, defaultStatus, groupMembers, groupLabels]);

  useEffect(() => {
    if (!open) return;
    if (!groupId) {
      setMembers([]);
      setLabels([]);
      setAssigneeId("");
      setSelectedLabels([]);
      return;
    }
    if (
      defaultGroupId &&
      String(defaultGroupId) === groupId &&
      groupMembers?.length
    ) {
      setMembers(groupMembers);
      setLabels(groupLabels || []);
      return;
    }
    let cancelled = false;
    apiFetch<{ group: GroupSummary }>(`/groups/${groupId}`)
      .then((res) => {
        if (!cancelled) {
          setMembers(res.group.members || []);
          setLabels(res.group.labels || []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [groupId, open, defaultGroupId, groupMembers, groupLabels]);

  function addSubtask() {
    const clean = subtaskInput.trim();
    if (!clean) return;
    setSubtasks((prev) => [...prev, clean]);
    setSubtaskInput("");
  }

  function toggleLabel(id: number) {
    setSelectedLabels((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setLoading(true);

    try {
      const res = await apiFetch<{ task: Task }>("/tasks", {
        method: "POST",
        body: {
          name: name.trim(),
          description,
          group_id: groupId ? Number(groupId) : null,
          status,
          priority,
          assignee_id: groupId && assigneeId ? Number(assigneeId) : null,
          due_date: dueDate || null,
          label_ids: selectedLabels,
          subtasks,
        },
      });
      setName("");
      setDescription("");
      setDueDate("");
      setSubtasks([]);
      setSelectedLabels([]);
      toast(dict.common.taskCreated);
      onCreated(res.task);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : dict.common.errorGeneric
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={dict.tasks.createModal.title}
      size="lg"
      closeLabel={dict.common.close}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            {dict.tasks.createModal.cancel}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={loading || !name.trim()}
            className="btn btn-primary"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            {loading
              ? dict.tasks.createModal.creating
              : dict.tasks.createModal.submit}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="alert-error">
            {error}
          </div>
        )}

        <div>
          <label htmlFor={`${uid}-name`} className="label">
            {dict.tasks.createModal.nameLabel}
          </label>
          <input
            id={`${uid}-name`}
            type="text"
            required
            autoFocus
            maxLength={160}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={dict.tasks.createModal.namePlaceholder}
            className="input font-medium"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-group`} className="label">
              {dict.tasks.createModal.groupLabel}
            </label>
            <select
              id={`${uid}-group`}
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="select"
            >
              <option value="">{dict.tasks.createModal.personalOption}</option>
              {groups
                .filter((g) => g.my_role !== "viewer")
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.key})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${uid}-due`} className="label">
              {dict.tasks.createModal.dueDateLabel}
            </label>
            <input
              id={`${uid}-due`}
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-status`} className="label">
              {dict.tasks.createModal.statusLabel}
            </label>
            <select
              id={`${uid}-status`}
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="select"
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {dict.status[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${uid}-priority`} className="label">
              {dict.tasks.createModal.priorityLabel}
            </label>
            <select
              id={`${uid}-priority`}
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="select"
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {dict.priority[p]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {groupId && members.length > 0 && (
          <div>
            <label htmlFor={`${uid}-assignee`} className="label">
              {dict.tasks.createModal.assigneeLabel}
            </label>
            <select
              id={`${uid}-assignee`}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="select"
            >
              <option value="">{dict.tasks.filters.unassigned}</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
          </div>
        )}

        {labels.length > 0 && (
          <div>
            <span className="label">{dict.tasks.createModal.labelsLabel}</span>
            <div className="flex flex-wrap gap-1.5">
              {labels.map((label) => {
                const active = selectedLabels.includes(label.id);
                return (
                  <button
                    key={label.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleLabel(label.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                    style={{
                      borderColor: active ? label.color : undefined,
                      backgroundColor: active ? `${label.color}1c` : undefined,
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

        <div>
          <span className="label">
            {dict.tasks.createModal.descriptionLabel}
          </span>
          <RichTextEditor
            value={description}
            onChange={setDescription}
            placeholder={dict.tasks.createModal.descriptionPlaceholder}
          />
        </div>

        <div>
          <label htmlFor={`${uid}-subtask`} className="label">
            {dict.tasks.createModal.subtasksLabel}
          </label>
          <div className="flex gap-2">
            <input
              id={`${uid}-subtask`}
              type="text"
              value={subtaskInput}
              onChange={(e) => setSubtaskInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder={dict.tasks.createModal.subtaskPlaceholder}
              className="input input-sm flex-1"
            />
            <button
              type="button"
              onClick={addSubtask}
              aria-label={dict.tasks.quickAdd}
              className="btn btn-secondary btn-icon btn-sm"
            >
              <Plus className="size-3.5" />
            </button>
          </div>
          {subtasks.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {subtasks.map((st, idx) => (
                <li
                  key={`${st}-${idx}`}
                  className="flex items-center justify-between rounded-lg border bg-surface-subtle/60 px-3 py-1.5 text-xs"
                >
                  <span>{st}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={dict.common.delete}
                    className="rounded p-0.5 text-foreground-subtle hover:text-rose-600"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </form>
    </Modal>
  );
}
