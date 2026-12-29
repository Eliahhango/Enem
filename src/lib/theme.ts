"use client";

export type ThemeMode = "dark" | "light";

const STORAGE_KEY = "ona_theme";

export function getSystemTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function resolveTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      applyThemeClass(saved);
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  const sys = getSystemTheme();
  applyThemeClass(sys);
  return sys;
}

export function applyThemeClass(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", mode === "dark");
}

export function toggleThemePreference(current: ThemeMode): ThemeMode {
  const next: ThemeMode = current === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
  applyThemeClass(next);
  return next;
}

export function subscribeSystemTheme(
  onChange: (mode: ThemeMode) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const handler = (e: MediaQueryListEvent) => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark") return;
    } catch {
      // ignore
    }
    const next: ThemeMode = e.matches ? "dark" : "light";
    applyThemeClass(next);
    onChange(next);
  };
  mq.addEventListener("change", handler);
  return () => mq.removeEventListener("change", handler);
}
