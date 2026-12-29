export default function Loading() {
  return (
    <div className="min-h-screen bg-[#F8F9FB] dark:bg-[#121212] flex items-center justify-center px-6">
      <div className="flex items-center gap-3 text-xs font-mono text-zinc-500 dark:text-white/50">
        <span className="w-2 h-2 rounded-full bg-indigo-500 dark:bg-[#CACCFD] animate-pulse" />
        <span>Loading ENEM workspace…</span>
      </div>
    </div>
  );
}
