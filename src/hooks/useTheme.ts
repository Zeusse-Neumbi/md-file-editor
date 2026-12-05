import { useCallback, useEffect, useState } from "react";

export type ThemePreference = "paper" | "graphite" | "system";
export type ResolvedTheme = "paper" | "graphite";

export const THEME_STORAGE_KEY = "md-editor-theme";

function isThemePreference(value: string | null): value is ThemePreference {
  return value === "paper" || value === "graphite" || value === "system";
}

export function readThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function systemTheme(): ResolvedTheme {
  if (typeof window.matchMedia !== "function") return "paper";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "graphite" : "paper";
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  return preference === "system" ? systemTheme() : preference;
}

export function applyTheme(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved === "graphite" ? "dark" : "light";
  return resolved;
}

/**
 * Applies the stored theme before React renders so the first paint does not flash.
 * Call once from main.tsx.
 */
export function initializeTheme(): void {
  applyTheme(readThemePreference());
}

export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>(readThemePreference);
  const [resolved, setResolved] = useState<ResolvedTheme>(() => resolveTheme(preference));

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    setResolved(applyTheme(next));
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // A blocked localStorage should not prevent theme changes for this session.
    }
  }, []);

  useEffect(() => {
    const next = applyTheme(preference);
    setResolved(next);

    if (preference !== "system" || typeof window.matchMedia !== "function") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      setResolved(applyTheme("system"));
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference]);

  const toggle = useCallback(() => {
    setPreference(resolved === "graphite" ? "paper" : "graphite");
  }, [resolved, setPreference]);

  return { preference, resolved, setPreference, toggle };
}
