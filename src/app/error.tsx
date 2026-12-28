"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#F8F9FB] dark:bg-[#121212] text-zinc-900 dark:text-[#EDEDEF] flex items-center justify-center px-6 py-16">
      <div className="max-w-md w-full border border-zinc-200 dark:border-[#313131] bg-white dark:bg-[#191919] p-8 space-y-5 text-center">
        <div className="w-10 h-10 mx-auto rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-normal text-zinc-900 dark:text-white">
            Something went wrong
          </h1>
          <p className="text-xs text-zinc-500 dark:text-white/60 leading-relaxed">
            {error.message || "An unexpected application error occurred."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111113] dark:bg-white/90 text-white dark:text-[#121212] px-4 py-2 text-xs font-medium cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try again</span>
          </button>
          <Link
            href="/status"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-[#313131] px-4 py-2 text-xs font-medium text-zinc-700 dark:text-white/80"
          >
            System Status
          </Link>
        </div>
      </div>
    </div>
  );
}
