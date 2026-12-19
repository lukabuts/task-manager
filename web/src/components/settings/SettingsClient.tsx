"use client";

import { useEffect, useId, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  Palette,
  Scale,
  Shield,
  Trash2,
  Unlink,
  Upload,
  User as UserIcon,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/client-api";
import { GitHubIcon, GoogleIcon } from "@/components/auth/OAuthButtons";
import { AppearanceStudio } from "@/components/settings/AppearanceStudio";
import { PrivacyDataSection } from "@/components/settings/PrivacyDataSection";
import { Avatar } from "@/components/ui/Avatar";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import type {
  Locale,
  OAuthProvider,
  OAuthProvidersMap,
  User,
} from "@/types";
import type { Dictionary } from "@/i18n";

type SettingsTab = "personalization" | "profile" | "security" | "privacy";

function parseTab(value: string | null): SettingsTab {
  if (value === "profile" || value === "security" || value === "privacy") {
    return value;
  }
  return "personalization";
}

export function SettingsClient({
  initialUser,
  oauthProviders = { google: false, github: false },
  locale,
  dict,
}: {
  initialUser: User;
  oauthProviders?: OAuthProvidersMap;
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const uid = useId();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>(() =>
    parseTab(searchParams.get("tab"))
  );

  const [oauthMsg, setOauthMsg] = useState<string | null>(null);
  const [oauthErr, setOauthErr] = useState<string | null>(null);
  const [oauthBusy, setOauthBusy] = useState<OAuthProvider | null>(null);

  useEffect(() => {
    const param = searchParams.get("tab");
    if (
      param === "personalization" ||
      param === "profile" ||
      param === "security" ||
      param === "privacy"
    ) {
      setActiveTab(param);
    }
  }, [searchParams]);

  useEffect(() => {
    const linked = searchParams.get("oauth_linked");
    const errCode = searchParams.get("oauth_error");
    if (!linked && !errCode) return;

    setActiveTab("security");

    if (linked) {
      setOauthMsg(dict.settings.connectedSuccess);
      setOauthErr(null);
      toast(dict.settings.connectedSuccess);
    } else if (errCode) {
      const msg =
        dict.auth.oauthErrors[
          errCode as keyof typeof dict.auth.oauthErrors
        ] || dict.auth.oauthErrors.link_failed;
      setOauthErr(msg);
      setOauthMsg(null);
      toast(msg, "error");
    }

    const params = new URLSearchParams(searchParams.toString());
    params.delete("oauth_linked");
    params.delete("oauth_error");
    params.set("tab", "security");
    router.replace(`/${locale}/app/settings?${params.toString()}`, {
      scroll: false,
    });
  }, [searchParams, locale, router, toast, dict]);

  function selectTab(next: SettingsTab) {
    setActiveTab(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "personalization") {
      params.delete("tab");
    } else {
      params.set("tab", next);
    }
    const qs = params.toString();
    router.replace(`/${locale}/app/settings${qs ? `?${qs}` : ""}`, {
      scroll: false,
    });
  }

  const [user, setUser] = useState<User>(initialUser);
  const [name, setName] = useState(initialUser.name);
  const [email, setEmail] = useState(initialUser.email);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [photoBusy, setPhotoBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteEmail, setDeleteEmail] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const hasPassword = user.has_password !== false;
  const socialAccounts = user.social_accounts ?? [];

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    setProfileErr(null);
    try {
      const res = await apiFetch<{ user: User }>("/profile", {
        method: "PATCH",
        body: { name: name.trim(), email: email.trim() },
      });
      setUser(res.user);
      setProfileMsg(dict.settings.savedMsg);
      toast(dict.settings.savedMsg);
      router.refresh();
    } catch (err) {
      setProfileErr(
        err instanceof ApiError ? err.message : dict.common.errorGeneric
      );
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const res = await apiFetch<{ user: User }>("/profile/photo", {
        method: "POST",
        formData: fd,
      });
      setUser(res.user);
      toast(dict.settings.savedMsg);
      router.refresh();
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.errorGeneric,
        "error"
      );
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handlePhotoDelete() {
    setPhotoBusy(true);
    try {
      const res = await apiFetch<{ user: User }>("/profile/photo", {
        method: "DELETE",
      });
      setUser(res.user);
      toast(dict.common.deleted);
      router.refresh();
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : dict.common.errorGeneric,
        "error"
      );
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleDisconnectProvider(provider: OAuthProvider) {
    setOauthBusy(provider);
    setOauthErr(null);
    setOauthMsg(null);
    try {
      const res = await apiFetch<{ user: User }>(`/auth/oauth/${provider}`, {
        method: "DELETE",
      });
      setUser(res.user);
      setOauthMsg(dict.settings.disconnectedSuccess);
      toast(dict.settings.disconnectedSuccess);
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : dict.common.errorGeneric;
      setOauthErr(msg);
      toast(msg, "error");
    } finally {
      setOauthBusy(null);
    }
  }

  async function updatePassword(e: FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);

    if (newPassword !== confirmPassword) {
      setPwErr(dict.auth.passwordMismatch);
      return;
    }

    setPwSaving(true);
    try {
      const body: Record<string, string> = {
        password: newPassword,
        password_confirmation: confirmPassword,
      };
      if (hasPassword) {
        body.current_password = currentPassword;
      }

      const res = await apiFetch<{ ok: boolean; user?: User }>(
        "/profile/password",
        {
          method: "PUT",
          body,
        }
      );
      if (res.user) {
        setUser(res.user);
      } else if (!hasPassword) {
        setUser((prev) => ({ ...prev, has_password: true }));
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwMsg(dict.settings.savedMsg);
      toast(dict.settings.savedMsg);
      router.refresh();
    } catch (err) {
      setPwErr(
        err instanceof ApiError ? err.message : dict.common.errorGeneric
      );
    } finally {
      setPwSaving(false);
    }
  }

  async function handleDeleteAccount(e: FormEvent) {
    e.preventDefault();
    if (hasPassword && !deletePassword) return;
    if (!hasPassword && !deleteEmail.trim()) return;

    if (
      !hasPassword &&
      deleteEmail.trim().toLowerCase() !== user.email.toLowerCase()
    ) {
      setDeleteErr(dict.settings.deleteEmailMismatch);
      return;
    }

    setDeleting(true);
    setDeleteErr(null);
    try {
      await apiFetch("/profile", {
        method: "DELETE",
        body: hasPassword
          ? { password: deletePassword }
          : { confirm_email: deleteEmail.trim() },
      });
      await apiFetch("/api/auth/logout", { method: "POST" });
      router.push(`/${locale}`);
      router.refresh();
    } catch (err) {
      setDeleteErr(
        err instanceof ApiError ? err.message : dict.common.errorGeneric
      );
      setDeleting(false);
    }
  }

  const tabs: Array<{
    key: SettingsTab;
    label: string;
    icon: typeof Palette;
  }> = [
    {
      key: "personalization",
      label: dict.settings.tabs.personalization,
      icon: Palette,
    },
    { key: "profile", label: dict.settings.tabs.profile, icon: UserIcon },
    { key: "security", label: dict.settings.tabs.security, icon: Shield },
    { key: "privacy", label: dict.settings.tabs.privacy, icon: Scale },
  ];

  const providerRows: Array<{
    id: OAuthProvider;
    name: string;
    enabled: boolean;
  }> = [
    { id: "google", name: "Google", enabled: oauthProviders.google },
    { id: "github", name: "GitHub", enabled: oauthProviders.github },
  ];

  const showConnectedAccountsCard =
    oauthProviders.google ||
    oauthProviders.github ||
    socialAccounts.length > 0;

  return (
    <div className="max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {dict.settings.title}
          </h1>
          <p className="mt-1 text-xs text-foreground-muted sm:text-sm">
            {dict.settings.subtitle}
          </p>
        </div>

        {/* Segmented Navigation Tabs */}
        <div
          role="tablist"
          aria-label={dict.settings.title}
          className="inline-flex w-full overflow-x-auto rounded-xl border bg-surface-subtle p-1 text-xs font-medium scrollbar-none sm:w-auto"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(tab.key)}
                className={cn(
                  "inline-flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 transition-colors sm:flex-none",
                  active
                    ? "bg-surface font-semibold text-foreground shadow-xs"
                    : "text-foreground-muted hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "size-3.5",
                    active && "text-brand-700 dark:text-brand-400"
                  )}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Personalization Tab */}
      {activeTab === "personalization" && (
        <div role="tabpanel">
          <AppearanceStudio locale={locale} dict={dict} />
        </div>
      )}

      {/* Profile Tab */}
      {activeTab === "profile" && (
        <div role="tabpanel" className="max-w-2xl space-y-6">
          {/* Profile Photo */}
          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="section-title">{dict.settings.photoTitle}</h2>
            <div className="flex flex-wrap items-center gap-4">
              <Avatar name={user.name} photo={user.photo} size="lg" />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="btn btn-secondary btn-sm cursor-pointer">
                    {photoBusy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Upload className="size-3.5" />
                    )}
                    <span>{dict.settings.uploadPhoto}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {user.photo && (
                    <button
                      type="button"
                      disabled={photoBusy}
                      onClick={handlePhotoDelete}
                      className="btn btn-danger-ghost btn-sm border"
                    >
                      <Trash2 className="size-3.5" />
                      {dict.settings.removePhoto}
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-foreground-subtle">
                  {dict.settings.photoHint}
                </p>
              </div>
            </div>
          </section>

          {/* Profile Information */}
          <form onSubmit={saveProfile} className="card space-y-4 p-5 sm:p-6">
            <h2 className="section-title">{dict.settings.profileTitle}</h2>

            {profileErr && (
              <div role="alert" className="alert-error">
                {profileErr}
              </div>
            )}
            {profileMsg && (
              <div role="status" className="alert-success">
                {profileMsg}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-name`} className="label">
                  {dict.auth.name}
                </label>
                <input
                  id={`${uid}-name`}
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label htmlFor={`${uid}-email`} className="label">
                  {dict.auth.email}
                </label>
                <input
                  id={`${uid}-email`}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="btn btn-primary"
            >
              {profileSaving && <Loader2 className="size-4 animate-spin" />}
              {dict.settings.saveProfileBtn}
            </button>
          </form>
        </div>
      )}

      {/* Security & Account Tab */}
      {activeTab === "security" && (
        <div role="tabpanel" className="max-w-2xl space-y-6">
          {/* Connected Accounts */}
          {showConnectedAccountsCard && (
            <section className="card space-y-4 p-5 sm:p-6">
              <div>
                <h2 className="section-title">
                  {dict.settings.connectedAccountsTitle}
                </h2>
                <p className="mt-1 text-xs text-foreground-muted">
                  {dict.settings.connectedAccountsDesc}
                </p>
              </div>

              {oauthErr && (
                <div role="alert" className="alert-error">
                  {oauthErr}
                </div>
              )}
              {oauthMsg && (
                <div role="status" className="alert-success">
                  {oauthMsg}
                </div>
              )}

              <div className="divide-y rounded-xl border bg-background/50">
                {providerRows
                  .filter(
                    (row) =>
                      row.enabled ||
                      socialAccounts.some((acc) => acc.provider === row.id)
                  )
                  .map((row) => {
                    const linked = socialAccounts.find(
                      (acc) => acc.provider === row.id
                    );
                    const isOnlyMethod =
                      linked && !hasPassword && socialAccounts.length <= 1;

                    return (
                      <div
                        key={row.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-surface">
                            {row.id === "google" ? (
                              <GoogleIcon className="size-4" />
                            ) : (
                              <GitHubIcon className="size-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">
                              {row.name}
                            </p>
                            <p className="truncate text-xs text-foreground-muted">
                              {linked
                                ? `${dict.settings.connectedAs} ${
                                    linked.email || linked.name || row.name
                                  }`
                                : dict.settings.notConnected}
                            </p>
                          </div>
                        </div>

                        {linked ? (
                          <button
                            type="button"
                            disabled={oauthBusy !== null || isOnlyMethod}
                            title={
                              isOnlyMethod
                                ? dict.settings.lastAuthMethodHint
                                : undefined
                            }
                            onClick={() => handleDisconnectProvider(row.id)}
                            className="btn btn-secondary btn-sm"
                          >
                            {oauthBusy === row.id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Unlink className="size-3.5" />
                            )}
                            <span>{dict.settings.disconnectProvider}</span>
                          </button>
                        ) : (
                          <a
                            href={`/api/auth/oauth/${row.id}?mode=link&locale=${locale}`}
                            onClick={() => setOauthBusy(row.id)}
                            className="btn btn-secondary btn-sm"
                          >
                            {oauthBusy === row.id && (
                              <Loader2 className="size-3.5 animate-spin" />
                            )}
                            <span>{dict.settings.connectProvider}</span>
                          </a>
                        )}
                      </div>
                    );
                  })}
              </div>

              {!hasPassword && socialAccounts.length <= 1 && (
                <p className="text-[11px] text-foreground-subtle">
                  {dict.settings.lastAuthMethodHint}
                </p>
              )}
            </section>
          )}

          {/* Update or Set Password */}
          <form onSubmit={updatePassword} className="card space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="section-title">
                {hasPassword
                  ? dict.settings.passwordTitle
                  : dict.settings.setPasswordTitle}
              </h2>
              {!hasPassword && (
                <p className="mt-1 text-xs text-foreground-muted">
                  {dict.settings.setPasswordDesc}
                </p>
              )}
            </div>

            {pwErr && (
              <div role="alert" className="alert-error">
                {pwErr}
              </div>
            )}
            {pwMsg && (
              <div role="status" className="alert-success">
                {pwMsg}
              </div>
            )}

            <div
              className={cn(
                "grid gap-3.5",
                hasPassword ? "sm:grid-cols-3" : "sm:grid-cols-2"
              )}
            >
              {hasPassword && (
                <div>
                  <label htmlFor={`${uid}-curpw`} className="label">
                    {dict.settings.currentPassword}
                  </label>
                  <div className="relative">
                    <input
                      id={`${uid}-curpw`}
                      type={showCurrentPw ? "text" : "password"}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="input pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((v) => !v)}
                      aria-label={
                        showCurrentPw
                          ? dict.auth.hidePassword
                          : dict.auth.showPassword
                      }
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-foreground-subtle hover:text-foreground"
                    >
                      {showCurrentPw ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor={`${uid}-newpw`} className="label">
                  {dict.settings.newPassword}
                </label>
                <div className="relative">
                  <input
                    id={`${uid}-newpw`}
                    type={showNewPw ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="input pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    aria-label={
                      showNewPw ? dict.auth.hidePassword : dict.auth.showPassword
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-foreground-subtle hover:text-foreground"
                  >
                    {showNewPw ? (
                      <EyeOff className="size-3.5" />
                    ) : (
                      <Eye className="size-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor={`${uid}-confirmpw`} className="label">
                  {dict.settings.confirmNewPassword}
                </label>
                <input
                  id={`${uid}-confirmpw`}
                  type={showNewPw ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input"
                />
              </div>
            </div>

            <button type="submit" disabled={pwSaving} className="btn btn-dark">
              {pwSaving && <Loader2 className="size-4 animate-spin" />}
              {hasPassword
                ? dict.settings.updatePasswordBtn
                : dict.settings.setPasswordBtn}
            </button>
          </form>

          {/* Danger Zone */}
          <form
            onSubmit={handleDeleteAccount}
            className="card space-y-4 border-rose-200 bg-rose-50/40 p-5 dark:border-rose-900/60 dark:bg-rose-950/20 sm:p-6"
          >
            <div>
              <h2 className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                {dict.settings.dangerTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-foreground-muted">
                {dict.settings.dangerDesc}
              </p>
            </div>

            {deleteErr && (
              <div role="alert" className="alert-error">
                {deleteErr}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {hasPassword ? (
                <input
                  type="password"
                  required
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder={dict.settings.enterPasswordDelete}
                  aria-label={dict.settings.enterPasswordDelete}
                  className="input min-w-[200px] flex-1"
                />
              ) : (
                <input
                  type="email"
                  required
                  value={deleteEmail}
                  onChange={(e) => setDeleteEmail(e.target.value)}
                  placeholder={dict.settings.enterEmailDelete}
                  aria-label={dict.settings.enterEmailDelete}
                  className="input min-w-[200px] flex-1"
                />
              )}
              <button
                type="submit"
                disabled={
                  deleting ||
                  (hasPassword ? !deletePassword : !deleteEmail.trim())
                }
                className="btn btn-danger"
              >
                {deleting && <Loader2 className="size-4 animate-spin" />}
                {dict.settings.deleteAccountBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Privacy & Data Tab */}
      {activeTab === "privacy" && (
        <div role="tabpanel">
          <PrivacyDataSection
            user={user}
            locale={locale}
            dict={dict}
            onGoToDelete={() => selectTab("security")}
          />
        </div>
      )}
    </div>
  );
}
