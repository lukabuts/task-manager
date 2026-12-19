"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn btn-secondary btn-sm print:hidden"
    >
      <Printer className="size-3.5" />
      <span>{label}</span>
    </button>
  );
}
