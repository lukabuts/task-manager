import { renderAdminEntry } from "@/components/admin/renderAdminEntry";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ oauth_error?: string }>;
}) {
  const sp = await searchParams;
  return renderAdminEntry("overview", sp.oauth_error ?? null);
}
