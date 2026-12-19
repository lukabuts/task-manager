"use client";

import { useId, useState, type FormEvent } from "react";
import { Check, Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { cn, getBadgeTextColor, GROUP_COLORS } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import type { GroupSummary } from "@/types";
import type { Dictionary } from "@/i18n";

export function CreateGroupModal({
  open,
  onClose,
  onCreated,
  dict,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (group: GroupSummary) => void;
  dict: Dictionary;
}) {
  const formId = useId();
  const uid = useId();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(GROUP_COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suggestedKey =
    name
      .replace(/[^A-Za-z0-9]/g, "")
      .slice(0, 4)
      .toUpperCase() || "";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ group: GroupSummary }>("/groups", {
        method: "POST",
        body: {
          name: name.trim(),
          key: key.trim() || undefined,
          description: description.trim() || undefined,
          color,
        },
      });
      setName("");
      setKey("");
      setDescription("");
      setColor(GROUP_COLORS[0]);
      toast(dict.common.groupCreated);
      onCreated(res.group);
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
      title={dict.groups.createModal.title}
      size="sm"
      closeLabel={dict.common.close}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            {dict.groups.createModal.cancel}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={loading || name.trim().length < 2}
            className="btn btn-primary"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            {loading
              ? dict.groups.createModal.creating
              : dict.groups.createModal.submit}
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
            {dict.groups.createModal.nameLabel}
          </label>
          <input
            id={`${uid}-name`}
            type="text"
            required
            minLength={2}
            maxLength={80}
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={dict.groups.createModal.namePlaceholder}
            className="input"
          />
        </div>

        <div>
          <label htmlFor={`${uid}-key`} className="label">
            {dict.groups.createModal.keyLabel}
          </label>
          <input
            id={`${uid}-key`}
            type="text"
            maxLength={8}
            value={key}
            onChange={(e) =>
              setKey(e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase())
            }
            placeholder={
              suggestedKey.length >= 2
                ? suggestedKey
                : dict.groups.createModal.keyPlaceholder
            }
            className="input font-mono uppercase"
          />
          <p className="hint">{dict.groups.createModal.keyHint}</p>
        </div>

        <div>
          <label htmlFor={`${uid}-desc`} className="label">
            {dict.groups.createModal.descLabel}
          </label>
          <textarea
            id={`${uid}-desc`}
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={dict.groups.createModal.descPlaceholder}
            className="textarea resize-none"
          />
        </div>

        <div>
          <span className="label">{dict.groups.createModal.colorLabel}</span>
          <div className="flex flex-wrap items-center gap-2">
            {GROUP_COLORS.map((c) => {
              const selected = color === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  aria-pressed={selected}
                  onClick={() => setColor(c)}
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
      </form>
    </Modal>
  );
}
