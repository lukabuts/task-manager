import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { serverApiFetch } from "@/lib/server-api";
import { GroupsDirectoryClient } from "@/components/groups/GroupsDirectoryClient";
import type { GroupSummary, Locale } from "@/types";

export default async function GroupsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);

  const res = await serverApiFetch<{ groups: GroupSummary[] }>("/groups");
  if (!res.ok || !res.data) {
    redirect(`/${safeLocale}/login`);
  }

  return (
    <GroupsDirectoryClient
      initialGroups={res.data.groups}
      locale={safeLocale}
      dict={dict}
    />
  );
}
