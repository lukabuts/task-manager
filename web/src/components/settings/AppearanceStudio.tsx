"use client";

import { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Check,
  CheckCircle2,
  Code2,
  Leaf,
  Loader2,
  Monitor,
  Moon,
  Palette,
  Pipette,
  RotateCcw,
  Sparkles,
  Sun,
} from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { WorkspacePreview } from "@/components/settings/WorkspacePreview";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useToast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/client-api";
import {
  CUSTOM_SEED_PRESETS,
  FONT_CATALOG,
  getCustomPreviewSwatches,
  HEX_COLOR_RE,
  matchesSpacePreset,
  PALETTE_CATALOG,
  SPACE_PRESETS,
  type SpacePresetId,
} from "@/lib/appearance";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/i18n";
import type {
  AppearancePreferences,
  ColorPaletteId,
  DensityId,
  FontFamilyId,
  FontScaleId,
  Locale,
  RadiusStyleId,
  SurfaceTintId,
  ThemeMode,
} from "@/types";

const SPACE_ICONS: Record<SpacePresetId, typeof Sparkles> = {
  classic: Sparkles,
  developer: Code2,
  designer: Palette,
  business: Briefcase,
  everyday: Leaf,
};

function PixelSwatchDisc({
  colors,
  selected,
}: {
  colors: [string, string, string];
  selected: boolean;
}) {
  const [primary, container, surface] = colors;
  return (
    <span
      className={cn(
        "relative flex size-12 items-center justify-center rounded-full transition-transform duration-150 group-hover:scale-105",
        selected
          ? "ring-2 ring-brand-500 ring-offset-2 ring-offset-surface"
          : "ring-1 ring-border-strong/70"
      )}
    >
      <svg
        viewBox="0 0 48 48"
        className="size-full overflow-hidden rounded-full"
        aria-hidden="true"
      >
        {/* Top half: Primary */}
        <path d="M0,0 H48 V24 H0 Z" fill={primary} />
        {/* Bottom-left: Container */}
        <path d="M0,24 H24 V48 H0 Z" fill={container} />
        {/* Bottom-right: Surface */}
        <path d="M24,24 H48 V48 H24 Z" fill={surface} />
      </svg>
      {selected && (
        <span className="absolute inset-0 m-auto flex size-6 items-center justify-center rounded-full bg-surface text-foreground shadow-card ring-1 ring-black/10 dark:ring-white/15">
          <Check className="size-3.5 stroke-[2.5]" />
        </span>
      )}
    </span>
  );
}

export function AppearanceStudio({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const {
    theme,
    resolved,
    appearance,
    setTheme,
    updateAppearance,
    resetAppearance,
  } = useTheme();
  const { toast } = useToast();

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [hexDraft, setHexDraft] = useState(
    appearance.custom_color || "#4285F4"
  );
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (appearance.custom_color && HEX_COLOR_RE.test(appearance.custom_color)) {
      setHexDraft(appearance.custom_color.toUpperCase());
    }
  }, [appearance.custom_color]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  async function persistProfile(payload: {
    theme?: ThemeMode;
    preferences?: Partial<AppearancePreferences>;
  }) {
    setSaveState("saving");
    try {
      await apiFetch("/profile", {
        method: "PATCH",
        body: payload,
      });
      setSaveState("saved");
    } catch {
      setSaveState("error");
      toast(dict.settings.syncError, "error");
    }
  }

  function persistDebounced(payload: {
    theme?: ThemeMode;
    preferences?: Partial<AppearancePreferences>;
  }) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSaveState("saving");
    debounceRef.current = setTimeout(() => {
      void persistProfile(payload);
    }, 250);
  }

  function handleThemeMode(next: ThemeMode) {
    setTheme(next);
    void persistProfile({ theme: next });
  }

  function handlePatch(
    patch: Partial<AppearancePreferences>,
    debounce = false
  ) {
    const next = updateAppearance(patch);
    if (debounce) {
      persistDebounced({ preferences: next });
    } else {
      void persistProfile({ preferences: next });
    }
  }

  function handleApplySpace(presetId: SpacePresetId) {
    const preset = SPACE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const next = updateAppearance(preset.appearance);
    const payload: {
      theme?: ThemeMode;
      preferences: AppearancePreferences;
    } = { preferences: next };
    if (preset.theme) {
      setTheme(preset.theme);
      payload.theme = preset.theme;
    }
    void persistProfile(payload);
  }

  function handleSelectPalette(palette: ColorPaletteId) {
    handlePatch({ palette });
  }

  function handleCustomHexPick(rawHex: string, debounce: boolean) {
    const normalized = rawHex.startsWith("#") ? rawHex : `#${rawHex}`;
    setHexDraft(normalized.toUpperCase());
    if (HEX_COLOR_RE.test(normalized)) {
      handlePatch(
        {
          palette: "custom",
          custom_color: normalized.toUpperCase(),
        },
        debounce
      );
    }
  }

  function handleReset() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const next = resetAppearance();
    void persistProfile({ preferences: next }).then(() => {
      toast(dict.settings.resetDone);
    });
  }

  const themeOptions = [
    { key: "light" as const, label: dict.settings.themes.light, icon: Sun },
    { key: "dark" as const, label: dict.settings.themes.dark, icon: Moon },
    {
      key: "system" as const,
      label: dict.settings.themes.system,
      icon: Monitor,
    },
  ];

  const customSwatches = getCustomPreviewSwatches(
    appearance.custom_color || "#4285F4",
    resolved === "dark"
  );

  return (
    <div className="space-y-5">
      {/* Studio Status & Reset Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-surface px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground-muted">
          {saveState === "saving" ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-brand-700 dark:text-brand-400" />
              <span>{dict.settings.syncSaving}</span>
            </>
          ) : saveState === "error" ? (
            <span className="text-rose-600 dark:text-rose-400">
              {dict.settings.syncError}
            </span>
          ) : (
            <>
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{dict.settings.syncSaved}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="btn btn-secondary btn-sm"
        >
          <RotateCcw className="size-3.5" />
          <span>{dict.settings.resetDefaults}</span>
        </button>
      </div>

      {/* Main 2-Column Studio Grid: Preview on top on mobile, sticky right on desktop */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px] xl:items-start">
        {/* Sticky Preview Column */}
        <div className="order-1 xl:order-2 xl:sticky xl:top-20">
          <WorkspacePreview dict={dict} onToggleMode={handleThemeMode} />
        </div>

        {/* Customization Controls Column */}
        <div className="order-2 space-y-6 xl:order-1">
          {/* 1. Quick Spaces (Persona Presets) */}
          <section className="card space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="section-title">{dict.settings.spacesTitle}</h2>
              <p className="mt-1 text-xs text-foreground-muted">
                {dict.settings.spacesSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {SPACE_PRESETS.map((preset) => {
                const Icon = SPACE_ICONS[preset.id];
                const active = matchesSpacePreset(appearance, preset.id);
                const meta = dict.settings.spaces[preset.id];
                const fontMeta = FONT_CATALOG.find(
                  (f) => f.id === preset.appearance.font_family
                );

                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleApplySpace(preset.id)}
                    className={cn(
                      "group relative flex flex-col items-start gap-2.5 rounded-xl border p-3.5 text-left transition-all",
                      active
                        ? "border-brand-500 bg-brand-400/10 ring-1 ring-brand-500/40"
                        : "bg-surface hover:border-border-strong hover:bg-surface-subtle/50"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex size-8 items-center justify-center rounded-lg border",
                          active
                            ? "border-brand-400/60 bg-brand-400 text-brand-foreground"
                            : "bg-surface-subtle text-foreground"
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className="flex items-center -space-x-1">
                        {preset.previewColors.map((hex, i) => (
                          <span
                            key={i}
                            className="size-3.5 rounded-full ring-2 ring-surface"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold text-foreground">
                          {meta.name}
                        </span>
                        {active && (
                          <Check className="size-3.5 text-brand-700 dark:text-brand-400" />
                        )}
                      </div>
                      <p className="text-[11px] leading-snug text-foreground-muted">
                        {meta.desc}
                      </p>
                    </div>

                    <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-foreground-subtle">
                      {fontMeta?.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Colors (Google Pixel Wallpaper & Style Inspired) */}
          <section className="card space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="section-title">{dict.settings.colorsTitle}</h2>
                <p className="mt-1 text-xs text-foreground-muted">
                  {dict.settings.colorsSubtitle}
                </p>
              </div>

              {/* Display Mode Pill */}
              <div
                role="group"
                aria-label={dict.settings.modeTitle}
                className="inline-flex rounded-xl border bg-surface-subtle p-1 text-xs font-medium"
              >
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = theme === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleThemeMode(opt.key)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors",
                        active
                          ? "bg-surface font-semibold text-foreground shadow-xs"
                          : "text-foreground-muted hover:text-foreground"
                      )}
                    >
                      <Icon className="size-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Circular 3-Tone Material You Swatches */}
            <div
              role="radiogroup"
              aria-label={dict.settings.colorsTitle}
              className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5"
            >
              {PALETTE_CATALOG.map((palette) => {
                const selected = appearance.palette === palette.id;
                const colors =
                  resolved === "dark"
                    ? palette.swatches.dark
                    : palette.swatches.light;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectPalette(palette.id)}
                    className="group flex flex-col items-center gap-2 rounded-xl py-2 transition-colors hover:bg-surface-subtle/50"
                  >
                    <PixelSwatchDisc colors={colors} selected={selected} />
                    <span
                      className={cn(
                        "text-xs transition-colors",
                        selected
                          ? "font-semibold text-foreground"
                          : "font-medium text-foreground-muted"
                      )}
                    >
                      {dict.settings.palettes[palette.id]}
                    </span>
                  </button>
                );
              })}

              {/* Custom Seed Swatch */}
              <button
                type="button"
                role="radio"
                aria-checked={appearance.palette === "custom"}
                onClick={() => handleSelectPalette("custom")}
                className="group flex flex-col items-center gap-2 rounded-xl py-2 transition-colors hover:bg-surface-subtle/50"
              >
                <span
                  className={cn(
                    "relative flex size-12 items-center justify-center rounded-full transition-transform duration-150 group-hover:scale-105",
                    appearance.palette === "custom"
                      ? "ring-2 ring-brand-500 ring-offset-2 ring-offset-surface"
                      : "ring-1 ring-border-strong/70"
                  )}
                >
                  {appearance.palette === "custom" ? (
                    <svg
                      viewBox="0 0 48 48"
                      className="size-full overflow-hidden rounded-full"
                      aria-hidden="true"
                    >
                      <path d="M0,0 H48 V24 H0 Z" fill={customSwatches[0]} />
                      <path d="M0,24 H24 V48 H0 Z" fill={customSwatches[1]} />
                      <path d="M24,24 H48 V48 H24 Z" fill={customSwatches[2]} />
                    </svg>
                  ) : (
                    <span
                      className="size-full rounded-full"
                      style={{
                        background:
                          "conic-gradient(#4285F4, #8B5CF6, #EC4899, #F97316, #FACC15, #10B981, #4285F4)",
                      }}
                    />
                  )}
                  <span className="absolute inset-0 m-auto flex size-6 items-center justify-center rounded-full bg-surface text-foreground shadow-card ring-1 ring-black/10 dark:ring-white/15">
                    <Pipette className="size-3.5" />
                  </span>
                </span>
                <span
                  className={cn(
                    "text-xs transition-colors",
                    appearance.palette === "custom"
                      ? "font-semibold text-foreground"
                      : "font-medium text-foreground-muted"
                  )}
                >
                  {dict.settings.palettes.custom}
                </span>
              </button>
            </div>

            {/* Custom Seed Color Generator Panel */}
            {appearance.palette === "custom" && (
              <div className="space-y-3 rounded-xl border bg-surface-subtle/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      {dict.settings.customSeedLabel}
                    </p>
                    <p className="mt-0.5 text-[11px] text-foreground-muted">
                      {dict.settings.customSeedHint}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="relative flex size-10 cursor-pointer items-center justify-center overflow-hidden rounded-lg border bg-surface shadow-xs ring-1 ring-black/5">
                      <input
                        type="color"
                        aria-label={dict.settings.customSeedLabel}
                        value={
                          HEX_COLOR_RE.test(hexDraft)
                            ? hexDraft
                            : appearance.custom_color || "#4285F4"
                        }
                        onChange={(e) =>
                          handleCustomHexPick(e.target.value, true)
                        }
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                      <span
                        className="size-full"
                        style={{
                          backgroundColor: HEX_COLOR_RE.test(hexDraft)
                            ? hexDraft
                            : appearance.custom_color || "#4285F4",
                        }}
                      />
                    </label>
                    <input
                      type="text"
                      value={hexDraft}
                      maxLength={7}
                      spellCheck={false}
                      onChange={(e) =>
                        handleCustomHexPick(e.target.value, true)
                      }
                      aria-label="Hex color code"
                      className="input input-sm w-24 font-mono uppercase"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {CUSTOM_SEED_PRESETS.map((seed) => {
                    const active =
                      (appearance.custom_color || "").toUpperCase() ===
                      seed.toUpperCase();
                    return (
                      <button
                        key={seed}
                        type="button"
                        aria-label={seed}
                        onClick={() => handleCustomHexPick(seed, false)}
                        className={cn(
                          "flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110",
                          active
                            ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface-subtle"
                            : "ring-1 ring-black/15"
                        )}
                        style={{ backgroundColor: seed }}
                      >
                        {active && (
                          <Check className="size-3.5 text-white drop-shadow" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Surface Tint Selector */}
            <div className="space-y-2.5 border-t pt-5">
              <span className="text-xs font-semibold text-foreground">
                {dict.settings.surfaceTintLabel}
              </span>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {(["tinted", "neutral"] as SurfaceTintId[]).map((mode) => {
                  const active = appearance.surface_tint === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handlePatch({ surface_tint: mode })}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                        active
                          ? "border-brand-500 bg-brand-400/10 ring-1 ring-brand-500/40"
                          : "bg-surface hover:border-border-strong hover:bg-surface-subtle/40"
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                          mode === "tinted"
                            ? "bg-brand-100 dark:bg-brand-950/60 border-brand-300 dark:border-brand-700"
                            : "bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700"
                        )}
                      >
                        <span
                          className={cn(
                            "size-4 rounded-full",
                            mode === "tinted"
                              ? "bg-brand-400"
                              : "bg-zinc-500 dark:bg-zinc-400"
                          )}
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-foreground">
                          {dict.settings.surfaceTints[mode]}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-foreground-muted">
                          {mode === "tinted"
                            ? dict.settings.surfaceTints.tintedDesc
                            : dict.settings.surfaceTints.neutralDesc}
                        </p>
                      </div>
                      {active && (
                        <Check className="size-4 shrink-0 text-brand-700 dark:text-brand-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Typography (Fonts for Every Persona) */}
          <section className="card space-y-5 p-5 sm:p-6">
            <div>
              <h2 className="section-title">{dict.settings.fontsTitle}</h2>
              <p className="mt-1 text-xs text-foreground-muted">
                {dict.settings.fontsSubtitle}
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label={dict.settings.fontsTitle}
              className="grid gap-2.5 sm:grid-cols-2"
            >
              {FONT_CATALOG.map((font) => {
                const active = appearance.font_family === font.id;
                const specimen = locale === "ka" ? "აა" : "Aa";
                return (
                  <button
                    key={font.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() =>
                      handlePatch({ font_family: font.id as FontFamilyId })
                    }
                    className={cn(
                      "flex items-start gap-3.5 rounded-xl border p-3.5 text-left transition-all",
                      active
                        ? "border-brand-500 bg-brand-400/10 ring-1 ring-brand-500/40"
                        : "bg-surface hover:border-border-strong hover:bg-surface-subtle/40"
                    )}
                  >
                    <span
                      style={{ fontFamily: font.cssPreviewStack }}
                      className={cn(
                        "flex size-12 shrink-0 items-center justify-center rounded-xl border text-xl font-semibold transition-colors",
                        active
                          ? "border-brand-400/60 bg-brand-400 text-brand-foreground"
                          : "bg-surface-subtle text-foreground"
                      )}
                    >
                      {specimen}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          style={{ fontFamily: font.cssPreviewStack }}
                          className="text-sm font-semibold text-foreground"
                        >
                          {font.name}
                        </span>
                        <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 text-[10px] font-medium text-foreground-muted">
                          {dict.settings.audiences[font.audienceKey]}
                        </span>
                      </div>

                      <p
                        style={{ fontFamily: font.cssPreviewStack }}
                        className="truncate text-xs text-foreground"
                      >
                        {dict.settings.fontSample}
                      </p>

                      <p className="text-[11px] leading-snug text-foreground-muted">
                        {dict.settings.fontDescriptions[font.id]}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Text Size Stepped Selector */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
              <span className="text-xs font-semibold text-foreground">
                {dict.settings.fontScaleLabel}
              </span>
              <div
                role="group"
                aria-label={dict.settings.fontScaleLabel}
                className="inline-flex rounded-xl border bg-surface-subtle p-1"
              >
                {(
                  [
                    { id: "sm", sizeClass: "text-[11px]" },
                    { id: "md", sizeClass: "text-[13px]" },
                    { id: "lg", sizeClass: "text-[15px]" },
                  ] as Array<{ id: FontScaleId; sizeClass: string }>
                ).map((item) => {
                  const active = appearance.font_scale === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handlePatch({ font_scale: item.id })}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-colors",
                        active
                          ? "bg-surface font-semibold text-foreground shadow-xs"
                          : "font-medium text-foreground-muted hover:text-foreground"
                      )}
                    >
                      <span className={cn("font-semibold", item.sizeClass)}>
                        {locale === "ka" ? "ა" : "A"}
                      </span>
                      <span>{dict.settings.fontScales[item.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. Shape & Density */}
          <section className="card space-y-5 p-5 sm:p-6">
            <div>
              <h2 className="section-title">{dict.settings.geometryTitle}</h2>
              <p className="mt-1 text-xs text-foreground-muted">
                {dict.settings.geometrySubtitle}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {/* Corner Shape */}
              <div className="space-y-2.5">
                <span className="text-xs font-semibold text-foreground">
                  {dict.settings.radiusLabel}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "sharp", boxClass: "rounded-[2px]" },
                      { id: "default", boxClass: "rounded-[8px]" },
                      { id: "rounded", boxClass: "rounded-[14px]" },
                    ] as Array<{ id: RadiusStyleId; boxClass: string }>
                  ).map((item) => {
                    const active = appearance.radius === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handlePatch({ radius: item.id })}
                        className={cn(
                          "flex flex-col items-center gap-2 rounded-xl border px-2 py-3 text-xs transition-all",
                          active
                            ? "border-brand-500 bg-brand-400/10 font-semibold text-foreground ring-1 ring-brand-500/40"
                            : "bg-surface font-medium text-foreground-muted hover:border-border-strong hover:text-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "size-7 border-2 transition-colors",
                            item.boxClass,
                            active
                              ? "border-brand-500 bg-brand-400/25"
                              : "border-foreground-subtle/60 bg-surface-subtle"
                          )}
                        />
                        <span>{dict.settings.radii[item.id]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interface Density */}
              <div className="space-y-2.5">
                <span className="text-xs font-semibold text-foreground">
                  {dict.settings.densityLabel}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "compact", gapClass: "gap-1" },
                      { id: "comfortable", gapClass: "gap-1.5" },
                      { id: "spacious", gapClass: "gap-2.5" },
                    ] as Array<{ id: DensityId; gapClass: string }>
                  ).map((item) => {
                    const active = appearance.density === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handlePatch({ density: item.id })}
                        className={cn(
                          "flex flex-col items-center gap-2 rounded-xl border px-2 py-3 text-xs transition-all",
                          active
                            ? "border-brand-500 bg-brand-400/10 font-semibold text-foreground ring-1 ring-brand-500/40"
                            : "bg-surface font-medium text-foreground-muted hover:border-border-strong hover:text-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-7 w-9 flex-col justify-center",
                            item.gapClass
                          )}
                        >
                          <span
                            className={cn(
                              "h-1 w-full rounded-full",
                              active ? "bg-brand-500" : "bg-foreground-subtle/60"
                            )}
                          />
                          <span
                            className={cn(
                              "h-1 w-3/4 rounded-full",
                              active
                                ? "bg-brand-400/80"
                                : "bg-foreground-subtle/40"
                            )}
                          />
                          <span
                            className={cn(
                              "h-1 w-5/6 rounded-full",
                              active
                                ? "bg-brand-400/60"
                                : "bg-foreground-subtle/30"
                            )}
                          />
                        </span>
                        <span>{dict.settings.densities[item.id]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 5. Interface Language */}
          <section className="card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div>
              <h2 className="section-title">{dict.settings.languageLabel}</h2>
              <p className="mt-1 text-xs text-foreground-muted">
                {dict.settings.languageHint}
              </p>
            </div>
            <LanguageSwitcher locale={locale} />
          </section>
        </div>
      </div>
    </div>
  );
}
