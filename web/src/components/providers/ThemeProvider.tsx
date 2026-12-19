"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  APPEARANCE_STORAGE_KEY,
  applyAppearanceToDocument,
  DEFAULT_APPEARANCE,
  normalizeAppearance,
  THEME_STORAGE_KEY,
} from "@/lib/appearance";
import {
  isOptionalStorageAllowed,
  STORAGE_CONSENT_EVENT,
} from "@/lib/legal/config";
import type { AppearancePreferences, ThemeMode, User } from "@/types";

interface ThemeContextValue {
  theme: ThemeMode;
  resolved: "light" | "dark";
  appearance: AppearancePreferences;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => ThemeMode;
  updateAppearance: (
    patch: Partial<AppearancePreferences>
  ) => AppearancePreferences;
  resetAppearance: () => AppearancePreferences;
  hydrateFromUser: (user: Pick<User, "id" | "theme" | "preferences">) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolved: "light",
  appearance: DEFAULT_APPEARANCE,
  setTheme: () => {},
  toggleTheme: () => "light",
  updateAppearance: () => DEFAULT_APPEARANCE,
  resetAppearance: () => DEFAULT_APPEARANCE,
  hydrateFromUser: () => {},
});

function resolveIsDark(mode: ThemeMode): boolean {
  if (typeof window === "undefined") return false;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return mode === "dark" || (mode === "system" && prefersDark);
}

function readStoredAppearance(): AppearancePreferences {
  if (typeof window === "undefined" || !isOptionalStorageAllowed()) {
    return { ...DEFAULT_APPEARANCE };
  }
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APPEARANCE };
    return normalizeAppearance(JSON.parse(raw) as Partial<AppearancePreferences>);
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("system");
  const [resolved, setResolved] = useState<"light" | "dark">("light");
  const [appearance, setAppearanceState] =
    useState<AppearancePreferences>(DEFAULT_APPEARANCE);

  const appearanceRef = useRef<AppearancePreferences>(DEFAULT_APPEARANCE);
  const hydratedUserIdRef = useRef<number | null>(null);
  const mountedRef = useRef(false);

  const applyThemeAndAppearance = useCallback(
    (mode: ThemeMode, nextAppearance: AppearancePreferences) => {
      const isDark = resolveIsDark(mode);
      document.documentElement.classList.toggle("dark", isDark);
      setResolved(isDark ? "dark" : "light");
      applyAppearanceToDocument(nextAppearance, isDark);
    },
    []
  );

  useEffect(() => {
    const allowed = isOptionalStorageAllowed();
    const storedTheme = allowed
      ? (localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode) || "system"
      : "system";
    const safeTheme: ThemeMode =
      storedTheme === "light" ||
      storedTheme === "dark" ||
      storedTheme === "system"
        ? storedTheme
        : "system";
    const storedAppearance = readStoredAppearance();

    appearanceRef.current = storedAppearance;
    setThemeState(safeTheme);
    setAppearanceState(storedAppearance);
    applyThemeAndAppearance(safeTheme, storedAppearance);
    mountedRef.current = true;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      const current = isOptionalStorageAllowed()
        ? (localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode) || "system"
        : "system";
      if (current === "system") {
        applyThemeAndAppearance("system", appearanceRef.current);
      }
    };
    const onConsentChange = () => {
      if (!isOptionalStorageAllowed()) {
        try {
          localStorage.removeItem(THEME_STORAGE_KEY);
          localStorage.removeItem(APPEARANCE_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
    };
    media.addEventListener("change", listener);
    window.addEventListener(STORAGE_CONSENT_EVENT, onConsentChange);
    return () => {
      media.removeEventListener("change", listener);
      window.removeEventListener(STORAGE_CONSENT_EVENT, onConsentChange);
    };
  }, [applyThemeAndAppearance]);

  useEffect(() => {
    if (!mountedRef.current) return;
    applyAppearanceToDocument(appearance, resolved === "dark");
  }, [appearance, resolved]);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      setThemeState(next);
      if (isOptionalStorageAllowed()) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
          // ignore
        }
      }
      applyThemeAndAppearance(next, appearanceRef.current);
    },
    [applyThemeAndAppearance]
  );

  const toggleTheme = useCallback((): ThemeMode => {
    const next: ThemeMode = resolved === "dark" ? "light" : "dark";
    setTheme(next);
    return next;
  }, [resolved, setTheme]);

  const updateAppearance = useCallback(
    (patch: Partial<AppearancePreferences>): AppearancePreferences => {
      const next = normalizeAppearance({
        ...appearanceRef.current,
        ...patch,
      });
      appearanceRef.current = next;
      setAppearanceState(next);
      if (isOptionalStorageAllowed()) {
        try {
          localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      const isDark = document.documentElement.classList.contains("dark");
      applyAppearanceToDocument(next, isDark);
      return next;
    },
    []
  );

  const resetAppearance = useCallback((): AppearancePreferences => {
    const next = { ...DEFAULT_APPEARANCE };
    appearanceRef.current = next;
    setAppearanceState(next);
    if (isOptionalStorageAllowed()) {
      try {
        localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    }
    const isDark = document.documentElement.classList.contains("dark");
    applyAppearanceToDocument(next, isDark);
    return next;
  }, []);

  const hydrateFromUser = useCallback(
    (user: Pick<User, "id" | "theme" | "preferences">) => {
      if (hydratedUserIdRef.current === user.id) return;
      hydratedUserIdRef.current = user.id;

      const safeTheme: ThemeMode =
        user.theme === "light" ||
        user.theme === "dark" ||
        user.theme === "system"
          ? user.theme
          : "system";
      const nextAppearance = normalizeAppearance(user.preferences);

      appearanceRef.current = nextAppearance;
      setThemeState(safeTheme);
      setAppearanceState(nextAppearance);

      if (isOptionalStorageAllowed()) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
          localStorage.setItem(
            APPEARANCE_STORAGE_KEY,
            JSON.stringify(nextAppearance)
          );
        } catch {
          // ignore
        }
      }

      applyThemeAndAppearance(safeTheme, nextAppearance);
    },
    [applyThemeAndAppearance]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolved,
        appearance,
        setTheme,
        toggleTheme,
        updateAppearance,
        resetAppearance,
        hydrateFromUser,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
