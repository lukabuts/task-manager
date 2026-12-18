import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { serverApiFetch } from "@/lib/server-api";
import { AppShell } from "@/components/workspace/AppShell";
import type { GroupSummary, Locale, User } from "@/types";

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
  }>("/auth/me");

  if (!meRes.ok || !meRes.data) {
    redirect(`/${safeLocale}/login`);
  }

  const dict = getDictionary(safeLocale);

  return (
    <AppShell
      user={meRes.data.user}
      initialGroups={meRes.data.groups}
      pendingInvitationsCount={meRes.data.pending_invitations_count}
      locale={safeLocale}
      dict={dict}
    >
      {children}
    </AppShell>
  );
}
