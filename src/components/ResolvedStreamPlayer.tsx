"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw, Server } from "lucide-react";
import { resolveStream } from "@/lib/resolve";

interface ResolvedStreamPlayerProps {
  type: "movie" | "tv";
  tmdbId: number | string;
  season?: number;
  episode?: number;
  title: string;
  poster?: string | null;
}

export function ResolvedStreamPlayer({
  type,
  tmdbId,
  season = 1,
  episode = 1,
  title,
  poster,
}: ResolvedStreamPlayerProps) {
  const [sources, setSources] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    setError("");
    setSources([]);
    setIndex(0);

    resolveStream({ type, tmdbId, season, episode })
      .then((data) => {
        if (!alive) return;
        if (data.sources.length === 0) {
          setStatus("error");
          setError("No playable stream sources were found.");
          return;
        }
        setSources(data.sources);
        setIndex(0);
        setStatus("ready");
      })
      .catch((err) => {
        if (!alive) return;
        setStatus("error");
        setError(err instanceof Error ? err.message : "Unable to resolve a stream.");
      });

    return () => {
      alive = false;
    };
  }, [type, tmdbId, season, episode, attempt]);

  const activeSrc = sources[index];

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      {poster && (
        <img
          src={poster}
          alt={title}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            status === "ready" ? "opacity-0 pointer-events-none" : "opacity-25"
          }`}
        />
      )}

      {status === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 text-white">
          <Loader2 className="w-7 h-7 animate-spin text-[#E50914]" />
          <p className="text-xs font-medium text-zinc-200">
            Resolving playable stream…
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center">
          <AlertCircle className="w-8 h-8 text-rose-400" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-white">
              Playback unavailable
            </p>
            <p className="text-xs text-zinc-400 max-w-md">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/[0.1] hover:bg-white/[0.16] text-xs font-medium text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {status === "ready" && activeSrc && (
        <>
          <iframe
            key={activeSrc}
            src={activeSrc}
            title={title}
            className="absolute inset-0 w-full h-full border-0 block"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
          {sources.length > 1 && (
            <div className="absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-1.5 rounded-xl bg-black/70 backdrop-blur-sm p-1.5">
              <span className="inline-flex items-center gap-1 px-2 text-[10px] font-mono uppercase text-zinc-400">
                <Server className="w-3 h-3" />
                Server
              </span>
              {sources.map((source, sourceIndex) => (
                <button
                  key={source}
                  type="button"
                  onClick={() => setIndex(sourceIndex)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    sourceIndex === index
                      ? "bg-[#E50914] text-white"
                      : "bg-white/[0.08] text-zinc-200 hover:bg-white/[0.16]"
                  }`}
                >
                  {sourceIndex + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
