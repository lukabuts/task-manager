import { getDictionary } from "@/i18n";
import { isValidLocale } from "@/i18n/config";
import { getServerToken, serverApiFetch } from "@/lib/server-api";
import { InviteAcceptCard } from "@/components/groups/InviteAcceptCard";
import type { GroupInvitation, Locale } from "@/types";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  const safeLocale: Locale = isValidLocale(locale) ? locale : "en";
  const dict = getDictionary(safeLocale);

  const [authToken, inviteRes] = await Promise.all([
    getServerToken(),
    serverApiFetch<{ invitation: GroupInvitation; is_expired: boolean }>(
      `/invitations/${token}`,
      { requireAuth: false }
    ),
  ]);

  return (
    <InviteAcceptCard
      invitation={inviteRes.data?.invitation ?? null}
      isExpired={inviteRes.data?.is_expired ?? false}
      isAuthenticated={Boolean(authToken)}
      locale={safeLocale}
      dict={dict}
    />
  );
}
