import { serverApiFetch } from "@/lib/server-api";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import type { AdminMePayload, AdminSection } from "@/components/admin/types";
import type { PublicAppStatus } from "@/types";

export async function renderAdminEntry(
  section: AdminSection,
  oauthError: string | null
) {
  const statusRes = await serverApiFetch<PublicAppStatus>("/public/status", {
    requireAuth: false,
  });
  const googleConfigured = statusRes.data?.oauth_configured?.google ?? true;
  const githubConfigured = statusRes.data?.oauth_configured?.github ?? true;
  const allowGithubAdmin = statusRes.data?.allow_github_admin_login ?? true;
  const maintenanceEnabled = statusRes.data?.maintenance_mode?.enabled ?? false;

  const adminRes = await serverApiFetch<AdminMePayload>("/admin/me");

  if (!adminRes.ok || !adminRes.data) {
    const authRes = await serverApiFetch<{ user: { email: string; is_admin?: boolean } }>("/auth/me");
    return (
      <AdminLoginGate
        oauthError={oauthError}
        googleConfigured={googleConfigured}
        githubConfigured={githubConfigured}
        allowGithubAdmin={allowGithubAdmin}
        currentUserEmail={authRes.ok ? authRes.data?.user?.email : null}
        currentUserIsAdmin={authRes.ok ? authRes.data?.user?.is_admin : false}
      />
    );
  }

  return (
    <AdminWorkspace
      initialSection={section}
      adminData={adminRes.data}
      initialMaintenance={maintenanceEnabled}
    />
  );
}
