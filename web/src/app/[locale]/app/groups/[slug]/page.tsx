import { notFound, redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { serverApiFetch } from "@/lib/server-api";
import { GroupWorkspaceClient } from "@/components/groups/GroupWorkspaceClient";
import type { GroupSummary, Locale, Task, User } from "@/types";

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);

  const [meRes, groupRes] = await Promise.all([
    serverApiFetch<{ user: User; groups: GroupSummary[] }>("/auth/me"),
    serverApiFetch<{ group: GroupSummary; tasks: Task[] }>(`/groups/${slug}`),
  ]);

  if (!meRes.ok || !meRes.data) {
    redirect(`/${safeLocale}/login`);
  }

  if (groupRes.status === 404 || !groupRes.data) {
    notFound();
  }

  return (
    <GroupWorkspaceClient
      initialGroup={groupRes.data.group}
      initialTasks={groupRes.data.tasks}
      allGroups={meRes.data.groups}
      currentUser={meRes.data.user}
      locale={safeLocale}
      dict={dict}
    />
  );
}
