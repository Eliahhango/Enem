"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: (string | SelectOption)[];
  size?: "xs" | "sm" | "md";
  className?: string;
  ariaLabel?: string;
}

export function Select({
  id,
  value,
  onChange,
  options,
  size = "md",
  className = "",
  ariaLabel,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const normalized: SelectOption[] = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o
  );

  const active =
    normalized.find((o) => o.value === value) || normalized[0] || { value, label: value };

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const sizeClasses =
    size === "xs"
      ? "px-2.5 py-1 text-[11px] rounded-lg"
      : size === "sm"
      ? "px-3 py-2 text-xs rounded-lg"
      : "px-3 py-2 text-sm rounded-lg";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 border border-zinc-200 dark:border-white/[0.1] bg-[#FAFAFA] dark:bg-[#191919] hover:border-zinc-300 dark:hover:border-white/20 text-zinc-900 dark:text-[#EDEDEF] transition-colors cursor-pointer focus:outline-none focus:border-zinc-900 dark:focus:border-white ${sizeClasses}`}
      >
        <span className="truncate">{active.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 min-w-[140px] rounded-xl border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#191919] shadow-xl py-1 z-50 max-h-60 overflow-y-auto animate-enter"
        >
          {normalized.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  selected
                    ? "bg-zinc-100 dark:bg-white/[0.08] text-zinc-900 dark:text-white font-medium"
                    : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.04]"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {selected && (
                  <Check className="w-3.5 h-3.5 text-zinc-900 dark:text-white shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
