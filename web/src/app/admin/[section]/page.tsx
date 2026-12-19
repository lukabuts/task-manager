import { redirect } from "next/navigation";
import { renderAdminEntry } from "@/components/admin/renderAdminEntry";
import { VALID_ADMIN_SECTIONS, type AdminSection } from "@/components/admin/types";

export const dynamic = "force-dynamic";

export default async function AdminSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ oauth_error?: string }>;
}) {
  const { section } = await params;
  const sp = await searchParams;

  if (!VALID_ADMIN_SECTIONS.has(section)) {
    redirect("/admin");
  }

  return renderAdminEntry(section as AdminSection, sp.oauth_error ?? null);
}
