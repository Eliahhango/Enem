"use client";

export type ThemeMode = "dark" | "light";
export type ThemePreference = "light" | "system" | "dark";

const STORAGE_KEY = "enem_theme";

export function getSystemTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function getThemePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // ignore
  }
  return "system";
}

export function applyThemeClass(mode: ThemeMode, animate = false): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 200);
  }
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
}

export function resolveTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  const pref = getThemePreference();
  const mode = pref === "system" ? getSystemTheme() : pref;
  applyThemeClass(mode, false);
  return mode;
}

export function setThemePreference(pref: ThemePreference): ThemeMode {
  try {
    if (pref === "system") {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, pref);
    }
  } catch {
    // ignore
  }
  const mode = pref === "system" ? getSystemTheme() : pref;
  applyThemeClass(mode, true);
  return mode;
}

export function toggleThemePreference(current: ThemeMode): ThemeMode {
  const next: ThemeMode = current === "dark" ? "light" : "dark";
  return setThemePreference(next);
}

export function subscribeSystemTheme(
  onChange: (mode: ThemeMode) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = (e: MediaQueryListEvent) => {
    if (getThemePreference() !== "system") return;
    const next: ThemeMode = e.matches ? "dark" : "light";
    applyThemeClass(next, true);
    onChange(next);
  };
  mq.addEventListener("change", handler);
  return () => mq.removeEventListener("change", handler);
}
