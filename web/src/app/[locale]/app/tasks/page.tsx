import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { serverApiFetch } from "@/lib/server-api";
import { TaskWorkspace } from "@/components/tasks/TaskWorkspace";
import type { GroupSummary, Label, Locale, Task, User } from "@/types";

export default async function AllTasksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);

  const [meRes, tasksRes] = await Promise.all([
    serverApiFetch<{ user: User; groups: GroupSummary[] }>("/auth/me"),
    serverApiFetch<{ tasks: Task[]; personal_labels: Label[] }>("/tasks"),
  ]);

  if (!meRes.ok || !meRes.data) {
    redirect(`/${safeLocale}/login`);
  }

  return (
    <TaskWorkspace
      initialTasks={tasksRes.data?.tasks || []}
      groups={meRes.data.groups}
      currentUser={meRes.data.user}
      labels={tasksRes.data?.personal_labels || []}
      locale={safeLocale}
      dict={dict}
      title={dict.tasks.title}
      subtitle={dict.tasks.subtitle}
    />
  );
}
