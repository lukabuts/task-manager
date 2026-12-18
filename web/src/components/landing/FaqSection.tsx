"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function FaqSection({
  items,
}: {
  items: Array<{ q: string; a: string }>;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y overflow-hidden rounded-xl border bg-surface shadow-card">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        const panelId = `faq-panel-${idx}`;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-subtle/50 sm:px-6"
            >
              <span className="text-sm font-semibold text-foreground sm:text-[15px]">
                {item.q}
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-foreground-subtle transition-transform duration-200",
                  isOpen && "rotate-180 text-foreground"
                )}
              />
            </button>
            {isOpen && (
              <div
                id={panelId}
                className="px-5 pb-5 text-sm leading-relaxed text-foreground-muted sm:px-6"
              >
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
