import { isOptionalStorageAllowed } from "@/lib/legal/config";
import type {
  AppearancePreferences,
  ColorPaletteId,
  DensityId,
  FontFamilyId,
  FontScaleId,
  RadiusStyleId,
  SurfaceTintId,
  ThemeMode,
} from "@/types";

export const THEME_STORAGE_KEY = "organizer_theme";
export const APPEARANCE_STORAGE_KEY = "organizer_appearance";
export const CUSTOM_VARS_STORAGE_KEY = "organizer_custom_vars";

export const VALID_PALETTES: readonly ColorPaletteId[] = [
  "amber",
  "pixel_blue",
  "sage",
  "lavender",
  "terracotta",
  "rose",
  "terminal",
  "monochrome",
  "custom",
];

export const VALID_FONTS: readonly FontFamilyId[] = [
  "inter",
  "jakarta",
  "grotesk",
  "plex",
  "lora",
  "nunito",
  "mono",
  "system",
];

export const VALID_FONT_SCALES: readonly FontScaleId[] = ["sm", "md", "lg"];
export const VALID_RADII: readonly RadiusStyleId[] = [
  "sharp",
  "default",
  "rounded",
];
export const VALID_DENSITIES: readonly DensityId[] = [
  "compact",
  "comfortable",
  "spacious",
];
export const VALID_SURFACE_TINTS: readonly SurfaceTintId[] = [
  "tinted",
  "neutral",
];

export const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  palette: "amber",
  custom_color: "#4285F4",
  surface_tint: "tinted",
  font_family: "inter",
  font_scale: "md",
  radius: "default",
  density: "comfortable",
};

export interface PaletteMeta {
  id: Exclude<ColorPaletteId, "custom">;
  /** [primary, container, surface] hex values for Pixel 3-sector swatch */
  swatches: {
    light: [string, string, string];
    dark: [string, string, string];
  };
}

export const PALETTE_CATALOG: PaletteMeta[] = [
  {
    id: "amber",
    swatches: {
      light: ["#FACC15", "#FEF08A", "#F8F7F5"],
      dark: ["#FACC15", "#422006", "#1C1A17"],
    },
  },
  {
    id: "pixel_blue",
    swatches: {
      light: ["#1A73E8", "#D2E3FC", "#F4F7FC"],
      dark: ["#8AB4F8", "#1E3A5F", "#12161E"],
    },
  },
  {
    id: "sage",
    swatches: {
      light: ["#2D7A5C", "#CDE8DC", "#F4F8F6"],
      dark: ["#7BD4B0", "#173D2F", "#111714"],
    },
  },
  {
    id: "lavender",
    swatches: {
      light: ["#6D4EC9", "#E3DAFB", "#F6F4FB"],
      dark: ["#B8A2FA", "#32225C", "#16131E"],
    },
  },
  {
    id: "terracotta",
    swatches: {
      light: ["#C85A32", "#FADBD0", "#FBF6F3"],
      dark: ["#F49A7A", "#4A2215", "#1C1411"],
    },
  },
  {
    id: "rose",
    swatches: {
      light: ["#C93E6A", "#FAD4E1", "#FBF4F6"],
      dark: ["#F593B1", "#4D172B", "#1C1216"],
    },
  },
  {
    id: "terminal",
    swatches: {
      light: ["#0D8078", "#C4ECE8", "#F2F7F7"],
      dark: ["#4FD8CC", "#0D3D3A", "#0D1515"],
    },
  },
  {
    id: "monochrome",
    swatches: {
      light: ["#1D1D20", "#DCDCE0", "#F7F7F8"],
      dark: ["#EDEDEF", "#333338", "#121214"],
    },
  },
];

export const CUSTOM_SEED_PRESETS: string[] = [
  "#4285F4",
  "#0EA5E9",
  "#10B981",
  "#F97316",
  "#EC4899",
  "#8B5CF6",
  "#14B8A6",
  "#EAB308",
];

export type FontAudienceKey =
  | "universal"
  | "designers"
  | "creative"
  | "business"
  | "editorial"
  | "everyday"
  | "developers"
  | "native";

export interface FontMeta {
  id: FontFamilyId;
  name: string;
  audienceKey: FontAudienceKey;
  cssPreviewStack: string;
}

export const FONT_CATALOG: FontMeta[] = [
  {
    id: "inter",
    name: "Inter",
    audienceKey: "universal",
    cssPreviewStack:
      'var(--font-inter), var(--font-georgian), system-ui, -apple-system, sans-serif',
  },
  {
    id: "jakarta",
    name: "Plus Jakarta Sans",
    audienceKey: "designers",
    cssPreviewStack:
      'var(--font-jakarta), var(--font-georgian), system-ui, -apple-system, sans-serif',
  },
  {
    id: "grotesk",
    name: "Space Grotesk",
    audienceKey: "creative",
    cssPreviewStack:
      'var(--font-grotesk), var(--font-georgian), system-ui, -apple-system, sans-serif',
  },
  {
    id: "plex",
    name: "IBM Plex Sans",
    audienceKey: "business",
    cssPreviewStack:
      'var(--font-plex), var(--font-georgian), system-ui, -apple-system, sans-serif',
  },
  {
    id: "lora",
    name: "Lora",
    audienceKey: "editorial",
    cssPreviewStack:
      'var(--font-lora), var(--font-georgian-serif), Georgia, serif',
  },
  {
    id: "nunito",
    name: "Nunito",
    audienceKey: "everyday",
    cssPreviewStack:
      'var(--font-nunito), var(--font-georgian), system-ui, -apple-system, sans-serif',
  },
  {
    id: "mono",
    name: "JetBrains Mono",
    audienceKey: "developers",
    cssPreviewStack:
      'var(--font-mono), var(--font-georgian), ui-monospace, SFMono-Regular, monospace',
  },
  {
    id: "system",
    name: "System UI",
    audienceKey: "native",
    cssPreviewStack:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", var(--font-georgian), sans-serif',
  },
];

export type SpacePresetId =
  | "classic"
  | "developer"
  | "designer"
  | "business"
  | "everyday";

export interface SpacePreset {
  id: SpacePresetId;
  appearance: Partial<AppearancePreferences>;
  theme?: ThemeMode;
  previewColors: [string, string, string];
}

export const SPACE_PRESETS: SpacePreset[] = [
  {
    id: "classic",
    appearance: {
      palette: "amber",
      surface_tint: "tinted",
      font_family: "inter",
      font_scale: "md",
      radius: "default",
      density: "comfortable",
    },
    previewColors: ["#FACC15", "#FEF08A", "#F8F7F5"],
  },
  {
    id: "developer",
    appearance: {
      palette: "terminal",
      surface_tint: "tinted",
      font_family: "mono",
      font_scale: "sm",
      radius: "sharp",
      density: "compact",
    },
    previewColors: ["#4FD8CC", "#0D3D3A", "#0D1515"],
  },
  {
    id: "designer",
    appearance: {
      palette: "lavender",
      surface_tint: "neutral",
      font_family: "jakarta",
      font_scale: "md",
      radius: "rounded",
      density: "spacious",
    },
    previewColors: ["#6D4EC9", "#E3DAFB", "#FAFAFA"],
  },
  {
    id: "business",
    appearance: {
      palette: "pixel_blue",
      surface_tint: "tinted",
      font_family: "plex",
      font_scale: "md",
      radius: "default",
      density: "comfortable",
    },
    previewColors: ["#1A73E8", "#D2E3FC", "#F4F7FC"],
  },
  {
    id: "everyday",
    appearance: {
      palette: "sage",
      surface_tint: "tinted",
      font_family: "nunito",
      font_scale: "lg",
      radius: "rounded",
      density: "spacious",
    },
    previewColors: ["#2D7A5C", "#CDE8DC", "#F4F8F6"],
  },
];

export function matchesSpacePreset(
  appearance: AppearancePreferences,
  presetId: SpacePresetId
): boolean {
  const preset = SPACE_PRESETS.find((p) => p.id === presetId);
  if (!preset) return false;
  return (Object.keys(preset.appearance) as Array<keyof AppearancePreferences>).every(
    (key) => appearance[key] === preset.appearance[key]
  );
}

export function normalizeAppearance(
  raw?: Partial<AppearancePreferences> | null
): AppearancePreferences {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_APPEARANCE };
  }

  const palette = VALID_PALETTES.includes(raw.palette as ColorPaletteId)
    ? (raw.palette as ColorPaletteId)
    : DEFAULT_APPEARANCE.palette;

  const customColor =
    typeof raw.custom_color === "string" && HEX_COLOR_RE.test(raw.custom_color)
      ? raw.custom_color.toUpperCase()
      : DEFAULT_APPEARANCE.custom_color;

  const surfaceTint = VALID_SURFACE_TINTS.includes(
    raw.surface_tint as SurfaceTintId
  )
    ? (raw.surface_tint as SurfaceTintId)
    : DEFAULT_APPEARANCE.surface_tint;

  const fontFamily = VALID_FONTS.includes(raw.font_family as FontFamilyId)
    ? (raw.font_family as FontFamilyId)
    : DEFAULT_APPEARANCE.font_family;

  const fontScale = VALID_FONT_SCALES.includes(raw.font_scale as FontScaleId)
    ? (raw.font_scale as FontScaleId)
    : DEFAULT_APPEARANCE.font_scale;

  const radius = VALID_RADII.includes(raw.radius as RadiusStyleId)
    ? (raw.radius as RadiusStyleId)
    : DEFAULT_APPEARANCE.radius;

  const density = VALID_DENSITIES.includes(raw.density as DensityId)
    ? (raw.density as DensityId)
    : DEFAULT_APPEARANCE.density;

  return {
    palette,
    custom_color: customColor,
    surface_tint: surfaceTint,
    font_family: fontFamily,
    font_scale: fontScale,
    radius,
    density,
  };
}

export const CUSTOM_VAR_KEYS: readonly string[] = [
  "--brand-50",
  "--brand-100",
  "--brand-200",
  "--brand-300",
  "--brand-400",
  "--brand-500",
  "--brand-600",
  "--brand-700",
  "--brand-800",
  "--brand-900",
  "--brand-950",
  "--brand-foreground",
  "--background",
  "--surface",
  "--surface-subtle",
  "--surface-elevated",
  "--border",
  "--border-strong",
  "--foreground",
  "--foreground-muted",
  "--foreground-subtle",
];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const clean = HEX_COLOR_RE.test(hex) ? hex : "#4285F4";
  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h: round1(h), s: round1(s * 100), l: round1(l * 100) };
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hh = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;

  if (hh < 1) {
    r = c;
    g = x;
  } else if (hh < 2) {
    r = x;
    g = c;
  } else if (hh < 3) {
    g = c;
    b = x;
  } else if (hh < 4) {
    g = x;
    b = c;
  } else if (hh < 5) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const m = ln - c / 2;
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const linear = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function fmt(h: number, s: number, l: number): string {
  return `${Math.round(h)} ${Math.round(clamp(s, 0, 100))}% ${round1(clamp(l, 0, 100))}%`;
}

/**
 * Generates Material You tonal CSS variable values (bare `H S% L%` format for Tailwind alpha support).
 */
export function buildCustomPaletteVars(
  hex: string,
  isDark: boolean,
  surfaceTint: SurfaceTintId
): Record<string, string> {
  const { h, s, l } = hexToHsl(hex);
  const isNearGray = s < 12;

  const primarySatLight = isNearGray ? s : clamp(s, 30, 92);
  const primarySatDark = isNearGray ? s : clamp(s, 45, 90);

  const primaryLightL = clamp(l, 34, 56);
  const primaryDarkL = clamp(l, 64, 78);

  const primaryH = h;
  const primaryS = isDark ? primarySatDark : primarySatLight;
  const primaryL = isDark ? primaryDarkL : primaryLightL;

  const primaryRgb = hslToRgb(primaryH, primaryS, primaryL);
  const primaryLum = relativeLuminance(primaryRgb);

  // Pick crisp accessible foreground against `--brand-400`
  const foreground =
    primaryLum > 0.42
      ? isDark
        ? isNearGray
          ? "240 10% 6%"
          : fmt(h, 45, 10)
        : "240 10% 4%"
      : "0 0% 100%";

  const softSat = isNearGray ? s : clamp(s * 0.72, 22, 78);
  const deepSat = isNearGray ? s : clamp(s * 0.65, 22, 72);

  const vars: Record<string, string> = {
    "--brand-50": fmt(h, softSat, 96),
    "--brand-100": fmt(h, softSat, 92),
    "--brand-200": fmt(h, softSat, 84),
    "--brand-300": fmt(primaryH, primaryS, clamp(primaryL + 7, 15, 92)),
    "--brand-400": fmt(primaryH, primaryS, primaryL),
    "--brand-500": fmt(primaryH, primaryS, clamp(primaryL - 7, 10, 88)),
    "--brand-600": fmt(h, primarySatLight, clamp(primaryLightL - 10, 22, 48)),
    "--brand-700": fmt(h, deepSat, clamp(primaryLightL - 16, 18, 40)),
    "--brand-800": fmt(h, deepSat, 26),
    "--brand-900": fmt(h, deepSat, 20),
    "--brand-950": fmt(h, deepSat, 12),
    "--brand-foreground": foreground,
  };

  if (surfaceTint === "tinted") {
    const surfaceSatLight = isNearGray ? 4 : clamp(s * 0.28, 12, 26);
    const surfaceSatDark = isNearGray ? 4 : clamp(s * 0.2, 10, 18);

    if (isDark) {
      vars["--background"] = fmt(h, surfaceSatDark, 7);
      vars["--surface"] = fmt(h, surfaceSatDark, 9.5);
      vars["--surface-subtle"] = fmt(h, surfaceSatDark + 2, 13.5);
      vars["--surface-elevated"] = fmt(h, surfaceSatDark + 1, 12);
      vars["--border"] = fmt(h, surfaceSatDark, 18.5);
      vars["--border-strong"] = fmt(h, surfaceSatDark, 27);
      vars["--foreground"] = fmt(h, Math.min(surfaceSatDark, 12), 94);
      vars["--foreground-muted"] = fmt(h, Math.min(surfaceSatDark, 10), 67);
      vars["--foreground-subtle"] = fmt(h, Math.min(surfaceSatDark, 8), 51);
    } else {
      vars["--background"] = fmt(h, surfaceSatLight, 97);
      vars["--surface"] = fmt(h, Math.min(surfaceSatLight, 18), 99.5);
      vars["--surface-subtle"] = fmt(h, surfaceSatLight, 94.5);
      vars["--surface-elevated"] = "0 0% 100%";
      vars["--border"] = fmt(h, Math.min(surfaceSatLight, 20), 87);
      vars["--border-strong"] = fmt(h, Math.min(surfaceSatLight, 18), 76);
      vars["--foreground"] = fmt(h, Math.min(surfaceSatLight, 14), 11);
      vars["--foreground-muted"] = fmt(h, Math.min(surfaceSatLight, 10), 37);
      vars["--foreground-subtle"] = fmt(h, Math.min(surfaceSatLight, 8), 52);
    }
  }

  return vars;
}

export function getCustomPreviewSwatches(
  hex: string,
  isDark: boolean
): [string, string, string] {
  const safeHex = HEX_COLOR_RE.test(hex) ? hex : "#4285F4";
  const { h, s, l } = hexToHsl(safeHex);
  const isNearGray = s < 12;

  const toHex = (hh: number, ss: number, ll: number) => {
    const [r, g, b] = hslToRgb(hh, ss, ll);
    return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
  };

  if (isDark) {
    const p = toHex(h, isNearGray ? s : clamp(s, 45, 90), clamp(l, 64, 78));
    const c = toHex(h, isNearGray ? s : clamp(s * 0.55, 22, 58), 22);
    const bg = toHex(h, isNearGray ? 4 : clamp(s * 0.2, 10, 18), 9);
    return [p, c, bg];
  }

  const p = toHex(h, isNearGray ? s : clamp(s, 30, 92), clamp(l, 34, 56));
  const c = toHex(h, isNearGray ? s : clamp(s * 0.68, 22, 74), 88);
  const bg = toHex(h, isNearGray ? 4 : clamp(s * 0.26, 12, 24), 96.5);
  return [p, c, bg];
}

export function applyAppearanceToDocument(
  appearance: AppearancePreferences,
  isDark: boolean
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  root.dataset.palette = appearance.palette;
  root.dataset.surfaceTint = appearance.surface_tint;
  root.dataset.font = appearance.font_family;
  root.dataset.fontScale = appearance.font_scale;
  root.dataset.radius = appearance.radius;
  root.dataset.density = appearance.density;

  // Always clear previously injected custom inline CSS variables first
  for (const key of CUSTOM_VAR_KEYS) {
    root.style.removeProperty(key);
  }

  if (appearance.palette === "custom" && appearance.custom_color) {
    const lightVars = buildCustomPaletteVars(
      appearance.custom_color,
      false,
      appearance.surface_tint
    );
    const darkVars = buildCustomPaletteVars(
      appearance.custom_color,
      true,
      appearance.surface_tint
    );
    const activeVars = isDark ? darkVars : lightVars;

    for (const [key, value] of Object.entries(activeVars)) {
      root.style.setProperty(key, value);
    }

    if (isOptionalStorageAllowed()) {
      try {
        localStorage.setItem(
          CUSTOM_VARS_STORAGE_KEY,
          JSON.stringify({ light: lightVars, dark: darkVars })
        );
      } catch {
        // ignore quota/private mode errors
      }
    } else {
      try {
        localStorage.removeItem(CUSTOM_VARS_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  } else {
    try {
      localStorage.removeItem(CUSTOM_VARS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  // Sync mobile browser chrome theme-color to active computed background
  try {
    const bg = getComputedStyle(root).getPropertyValue("--background").trim();
    if (bg) {
      let meta = document.querySelector<HTMLMetaElement>(
        'meta[name="theme-color"][data-dynamic-theme="true"]'
      );
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", "theme-color");
        meta.setAttribute("data-dynamic-theme", "true");
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", `hsl(${bg})`);
    }
  } catch {
    // ignore
  }
}
