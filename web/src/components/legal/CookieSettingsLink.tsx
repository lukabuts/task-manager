"use client";

import { useStorageConsent } from "@/components/providers/StorageConsentProvider";

export function CookieSettingsLink({
  label,
  className = "transition-colors hover:text-foreground",
}: {
  label: string;
  className?: string;
}) {
  const { openModal } = useStorageConsent();
  return (
    <button type="button" onClick={openModal} className={className}>
      {label}
    </button>
  );
}
