import React from "react";

export function SurfaceCard({
  children,
  className = "",
  interactive = false,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ${
        interactive
          ? "transition-all duration-150 hover:border-zinc-300 dark:hover:border-white/[0.14] hover:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.06)] dark:hover:bg-[#15161C]"
          : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  accent = false,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
        accent
          ? "bg-[#111113] dark:bg-[#17181E] border-[#111113] dark:border-white/[0.1] text-white"
          : "bg-white dark:bg-[#111216] border-zinc-200/90 dark:border-white/[0.07] text-zinc-900 dark:text-[#EDEDEF]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${
            accent ? "text-zinc-400" : "text-zinc-500 dark:text-[#8A8F98]"
          }`}
        >
          {label}
        </span>
        {icon && (
          <span className={accent ? "text-zinc-400" : "text-zinc-400 dark:text-zinc-500"}>
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="text-2xl sm:text-3xl font-semibold tracking-tight font-mono tabular-nums">
          {value}
        </span>
        {sub && (
          <span
            className={`text-[11px] font-medium ${
              accent ? "text-zinc-400" : "text-zinc-500 dark:text-[#63666F]"
            }`}
          >
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-white/[0.06]">
      <div>
        {eyebrow && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-zinc-900 dark:text-[#EDEDEF]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-zinc-500 dark:text-[#8A8F98] mt-1 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
