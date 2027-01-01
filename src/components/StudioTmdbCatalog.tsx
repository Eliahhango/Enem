"use client";

import { useState } from "react";
import { Film, Tv } from "lucide-react";
import { StudioTmdbMovies } from "@/components/StudioTmdbMovies";
import { StudioTmdbTv } from "@/components/StudioTmdbTv";

type CatalogTab = "movies" | "tv";

export function StudioTmdbCatalog() {
  const [tab, setTab] = useState<CatalogTab>("movies");

  return (
    <div className="space-y-4">
      <div className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] p-1">
        <button
          type="button"
          onClick={() => setTab("movies")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            tab === "movies"
              ? "bg-[#E50914] text-white"
              : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>Movies</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("tv")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            tab === "tv"
              ? "bg-[#E50914] text-white"
              : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
          }`}
        >
          <Tv className="w-3.5 h-3.5" />
          <span>TV Series</span>
        </button>
      </div>

      {tab === "movies" ? <StudioTmdbMovies /> : <StudioTmdbTv />}
    </div>
  );
}
