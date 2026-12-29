import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#121212] text-zinc-900 dark:text-white/90 flex flex-col items-center justify-center px-6 py-16">
      <div className="max-w-md w-full border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] p-8 space-y-6 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 border border-zinc-200 dark:border-[#313131] bg-white dark:bg-[#121212] text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-white/60">
          Error 404
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-normal tracking-tight text-zinc-900 dark:text-white/95">
            Page not found
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-white/60 leading-relaxed">
            The route you requested does not exist or may have moved within the ENEM workspace.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 dark:bg-white/90 text-white dark:text-[#121212] px-4 py-2 text-xs font-medium hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Landing Page</span>
          </Link>
          <Link
            href="/intelligence"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-200 dark:border-[#313131] bg-white dark:bg-[#121212] px-4 py-2 text-xs font-medium text-zinc-800 dark:text-white/85 hover:bg-zinc-100 dark:hover:bg-[#242424] transition-colors"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Workspace</span>
          </Link>
        </div>

        <div className="pt-4 border-t border-zinc-200 dark:border-white/[0.08]">
          <Link
            href="/status"
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-500 dark:text-white/50 hover:text-zinc-900 dark:hover:text-white"
          >
            <span>Check System Status</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
