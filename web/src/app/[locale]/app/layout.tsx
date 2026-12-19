import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { serverApiFetch } from "@/lib/server-api";
import { AppShell } from "@/components/workspace/AppShell";
import { LegalConsentGate } from "@/components/legal/LegalConsentGate";
import type { GroupSummary, Locale, PublicAppStatus, User } from "@/types";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";

  const meRes = await serverApiFetch<{
    user: User;
    groups: GroupSummary[];
    pending_invitations_count: number;
    app_status?: PublicAppStatus;
  }>("/auth/me");

  if (!meRes.ok || !meRes.data) {
    redirect(`/${safeLocale}/login`);
  }

  const maintenance = meRes.data.app_status?.maintenance_mode;
  if (maintenance?.enabled && !meRes.data.user.is_admin) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-6">
        <div className="card max-w-md p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
            <AlertTriangle className="size-6" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-foreground">
            Scheduled Maintenance
          </h1>
          <p className="mt-2 text-sm text-foreground-muted">
            {maintenance.message || "We will be back shortly."}
          </p>
        </div>
      </div>
    );
  }

  const dict = getDictionary(safeLocale);

  if (meRes.data.user.legal && !meRes.data.user.legal.accepted) {
    return (
      <LegalConsentGate
        user={meRes.data.user}
        locale={safeLocale}
        dict={dict}
      />
    );
  }

  const announcementBanner = meRes.data.app_status?.announcement_banner;

  return (
    <AppShell
      user={meRes.data.user}
      initialGroups={meRes.data.groups}
      pendingInvitationsCount={meRes.data.pending_invitations_count}
      locale={safeLocale}
      dict={dict}
      announcementBanner={announcementBanner}
    >
      {children}
    </AppShell>
  );
}
