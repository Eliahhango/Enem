import React from "react";

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; dot: string }
> = {
  Planning: {
    bg: "bg-zinc-100 dark:bg-white/[0.06] border-zinc-200 dark:border-white/[0.08]",
    text: "text-zinc-700 dark:text-zinc-300",
    dot: "bg-zinc-500 dark:bg-zinc-400",
  },
  "In progress": {
    bg: "bg-amber-50 dark:bg-amber-500/10 border-amber-200/80 dark:border-amber-500/20",
    text: "text-amber-800 dark:text-amber-300",
    dot: "bg-amber-500 dark:bg-amber-400",
  },
  Review: {
    bg: "bg-indigo-50 dark:bg-indigo-500/10 border-indigo-200/80 dark:border-indigo-500/20",
    text: "text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500 dark:bg-indigo-400",
  },
  Completed: {
    bg: "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/20",
    text: "text-emerald-800 dark:text-emerald-300",
    dot: "bg-emerald-500 dark:bg-emerald-400",
  },
};

export function StatusPill({ status }: { status: string }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.Planning;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${s.bg} ${s.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      <span>{status}</span>
    </span>
  );
}

export function CategoryPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "indigo" | "emerald" | "amber";
}) {
  const tones = {
    neutral:
      "bg-zinc-100 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-white/[0.08]",
    indigo:
      "bg-[#EFEAFB] dark:bg-indigo-500/15 text-[#4338CA] dark:text-indigo-300 border-indigo-200/60 dark:border-indigo-500/25",
    emerald:
      "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-500/25",
    amber:
      "bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-500/25",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${tones[tone]}`}
    >
      {label}
    </span>
  );
}
