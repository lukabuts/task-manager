"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client-api";
import { AdminShell } from "./AdminShell";
import { AuditSection } from "./AuditSection";
import { ControlsSection } from "./ControlsSection";
import { GroupsSection } from "./GroupsSection";
import { OverviewSection } from "./OverviewSection";
import { SecuritySection } from "./SecuritySection";
import { SystemSection } from "./SystemSection";
import { TasksSection } from "./TasksSection";
import { UsersSection } from "./UsersSection";
import type { AdminMePayload, AdminSection } from "./types";

export function AdminWorkspace({
  initialSection,
  adminData,
  initialMaintenance,
}: {
  initialSection: AdminSection;
  adminData: AdminMePayload;
  initialMaintenance: boolean;
}) {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>(initialSection);
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(initialMaintenance);

  const navigate = useCallback(
    (next: AdminSection) => {
      setSection(next);
      const href = next === "overview" ? "/admin" : `/admin/${next}`;
      router.push(href);
    },
    [router]
  );

  const toggleMaintenance = useCallback(async () => {
    const next = !maintenanceEnabled;
    await apiFetch("/admin/settings/maintenance_mode", {
      method: "PATCH",
      body: { enabled: next },
    });
    setMaintenanceEnabled(next);
  }, [maintenanceEnabled]);

  let view = <OverviewSection onNavigate={navigate} onMaintenanceChange={setMaintenanceEnabled} />;
  if (section === "users") view = <UsersSection />;
  else if (section === "tasks") view = <TasksSection />;
  else if (section === "groups") view = <GroupsSection />;
  else if (section === "controls") view = <ControlsSection onMaintenanceChange={setMaintenanceEnabled} />;
  else if (section === "security") view = <SecuritySection />;
  else if (section === "audit") view = <AuditSection />;
  else if (section === "system") view = <SystemSection />;

  return (
    <AdminShell
      adminData={adminData}
      activeSection={section}
      onNavigate={navigate}
      maintenanceEnabled={maintenanceEnabled}
      onToggleMaintenance={toggleMaintenance}
    >
      {view}
    </AdminShell>
  );
}
