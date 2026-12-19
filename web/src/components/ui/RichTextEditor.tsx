"use client";

import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading2,
  Quote,
  Code,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  editable = true,
  minHeight = "min-h-[120px]",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  editable?: boolean;
  minHeight?: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    editable,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: placeholder || "",
      }),
    ],
    content: value || "",
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class: cn("tiptap-content px-3.5 py-2.5", minHeight),
      },
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "", false);
    }
  }, [value, editor]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(editable);
    }
  }, [editable, editor]);

  if (!editor) {
    return (
      <div
        className={cn(
          "rounded-lg border bg-surface px-3.5 py-2.5 text-sm text-foreground-muted",
          minHeight
        )}
      />
    );
  }

  const groups = [
    [
      {
        icon: Bold,
        active: editor.isActive("bold"),
        action: () => editor.chain().focus().toggleBold().run(),
        label: "Bold",
      },
      {
        icon: Italic,
        active: editor.isActive("italic"),
        action: () => editor.chain().focus().toggleItalic().run(),
        label: "Italic",
      },
      {
        icon: Heading2,
        active: editor.isActive("heading", { level: 2 }),
        action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        label: "Heading",
      },
    ],
    [
      {
        icon: List,
        active: editor.isActive("bulletList"),
        action: () => editor.chain().focus().toggleBulletList().run(),
        label: "Bullet list",
      },
      {
        icon: ListOrdered,
        active: editor.isActive("orderedList"),
        action: () => editor.chain().focus().toggleOrderedList().run(),
        label: "Numbered list",
      },
    ],
    [
      {
        icon: Quote,
        active: editor.isActive("blockquote"),
        action: () => editor.chain().focus().toggleBlockquote().run(),
        label: "Quote",
      },
      {
        icon: Code,
        active: editor.isActive("codeBlock"),
        action: () => editor.chain().focus().toggleCodeBlock().run(),
        label: "Code block",
      },
    ],
  ];

  return (
    <div className="overflow-hidden rounded-lg border bg-surface shadow-xs transition-[border-color,box-shadow] hover:border-border-strong focus-within:border-brand-500 focus-within:ring-[3px] focus-within:ring-brand-400/25">
      {editable && (
        <div className="flex flex-wrap items-center gap-1 border-b bg-surface-subtle/60 px-2 py-1.5">
          {groups.map((grp, gIdx) => (
            <div key={gIdx} className="flex items-center gap-0.5">
              {gIdx > 0 && (
                <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
              )}
              {grp.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={tool.action}
                    title={tool.label}
                    aria-label={tool.label}
                    aria-pressed={tool.active}
                    className={cn(
                      "rounded-md p-1.5 text-foreground-muted transition-colors hover:bg-surface hover:text-foreground",
                      tool.active &&
                        "bg-brand-400/25 text-foreground dark:bg-brand-400/20"
                    )}
                  >
                    <Icon className="size-3.5" />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
