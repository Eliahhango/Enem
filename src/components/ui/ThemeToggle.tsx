"use client";

import React, { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  getThemePreference,
  resolveTheme,
  setThemePreference,
  subscribeSystemTheme,
  ThemePreference,
} from "@/lib/theme";

const OPTIONS: {
  value: ThemePreference;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "system", label: "System theme", icon: Monitor },
  { value: "dark", label: "Dark theme", icon: Moon },
];

export function ThemeToggle() {
  const [pref, setPref] = useState<ThemePreference>("system");

  useEffect(() => {
    resolveTheme();
    setPref(getThemePreference());
    return subscribeSystemTheme(() => {
      setPref(getThemePreference());
    });
  }, []);

  function select(next: ThemePreference) {
    setPref(next);
    setThemePreference(next);
  }

  return (
    <div
      role="group"
      aria-label="Theme switcher"
      className="inline-flex items-center rounded-full border border-zinc-200 dark:border-white/[0.1] bg-zinc-100/90 dark:bg-white/[0.04] p-0.5"
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = pref === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            title={opt.label}
            aria-label={opt.label}
            aria-pressed={active}
            onClick={() => select(opt.value)}
            className={`p-1.5 rounded-full transition-all duration-150 cursor-pointer ${
              active
                ? "bg-white dark:bg-[#23252E] text-zinc-900 dark:text-white shadow-xs"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        );
      })}
    </div>
  );
}
