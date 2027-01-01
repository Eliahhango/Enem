"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  ExternalLink,
  Film,
  Loader2,
  Play,
  Search,
  Star,
  X,
} from "lucide-react";
import type {
  MovieCategory,
  MovieDetail,
  MovieSummary,
  MovieVideo,
  TmdbGenre,
} from "@/lib/tmdb";

const CATEGORIES: Array<{ id: MovieCategory; label: string }> = [
  { id: "popular", label: "Popular" },
  { id: "trending", label: "Trending" },
  { id: "now_playing", label: "Now Playing" },
  { id: "top_rated", label: "Top Rated" },
  { id: "upcoming", label: "Upcoming" },
];

export function StudioTmdbMovies() {
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [genres, setGenres] = useState<TmdbGenre[]>([]);
  const [category, setCategory] = useState<MovieCategory>("popular");
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [error, setError] = useState("");

  const [activeMovieId, setActiveMovieId] = useState<number | null>(null);
  const [movieDetail, setMovieDetail] = useState<MovieDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<MovieVideo | null>(null);

  const loadMovies = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        category,
        page: String(page),
      });
      if (activeQuery) params.set("q", activeQuery);
      if (selectedGenre && !activeQuery) params.set("genre", String(selectedGenre));

      const res = await fetch(`/api/movies?${params.toString()}`);
      const data = await res.json();

      if (res.status === 503 && data.configured === false) {
        setConfigured(false);
        setMovies([]);
        setError(data.error || "TMDB is not configured.");
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Unable to fetch movies.");
      }

      setConfigured(true);
      setMovies(Array.isArray(data.results) ? data.results : []);
      if (Array.isArray(data.genres) && data.genres.length > 0) {
        setGenres(data.genres);
      }
      setTotalPages(Math.max(1, Number(data.totalPages) || 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load movies.");
    } finally {
      setLoading(false);
    }
  }, [activeQuery, category, page, selectedGenre]);

  useEffect(() => {
    loadMovies();
  }, [loadMovies]);

  const openMovie = useCallback(async (id: number) => {
    setActiveMovieId(id);
    setMovieDetail(null);
    setSelectedVideo(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/movies/${id}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load movie details.");
      }
      const detail: MovieDetail = data.movie;
      setMovieDetail(detail);
      setSelectedVideo(detail.primaryVideo || null);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Failed to load movie details."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeMovieId === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveMovieId(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeMovieId]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setActiveQuery(searchInput.trim());
  }

  function clearSearch() {
    setSearchInput("");
    setActiveQuery("");
    setPage(1);
  }

  function selectCategory(next: MovieCategory) {
    setActiveQuery("");
    setSearchInput("");
    setSelectedGenre(null);
    setCategory(next);
    setPage(1);
  }

  function toggleGenre(genreId: number) {
    setActiveQuery("");
    setSearchInput("");
    setSelectedGenre((prev) => (prev === genreId ? null : genreId));
    setPage(1);
  }

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((c) => {
            const isActive = !activeQuery && !selectedGenre && category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectCategory(c.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#E50914] text-white"
                    : "border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search TMDB movies…"
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E50914]/40"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#E50914] hover:bg-[#c80812] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Search
          </button>
          {activeQuery && (
            <button
              type="button"
              onClick={clearSearch}
              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Genre Strip */}
      {genres.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {genres.map((g) => {
            const isSelected = !activeQuery && selectedGenre === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGenre(g.id)}
                className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-zinc-900 dark:bg-white text-white dark:text-[#111215] border-transparent"
                    : "border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {g.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Env missing notice */}
      {!configured && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            TMDB API Token Not Configured
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-200/80">
            Add <code>TMDB_ACCESS_TOKEN</code> in Vercel Environment Variables and redeploy.
          </p>
        </div>
      )}

      {configured && error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {activeQuery && !loading && configured && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Search results for{" "}
          <span className="font-semibold text-zinc-900 dark:text-white">
            &ldquo;{activeQuery}&rdquo;
          </span>
        </p>
      )}

      {/* Poster Grid */}
      {loading ? (
        <div className="flex items-center gap-2 text-xs text-zinc-500 py-6">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Fetching movies from TMDB…</span>
        </div>
      ) : configured && movies.length === 0 && !error ? (
        <div className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] p-8 text-center text-xs text-zinc-500">
          No movies matched your filter.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {movies.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => openMovie(m.id)}
              className="group/movie text-left rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] overflow-hidden hover:border-zinc-400 dark:hover:border-white/25 hover:shadow-md transition-all flex flex-col cursor-pointer"
            >
              <div className="relative aspect-[2/3] w-full bg-zinc-900 overflow-hidden">
                {m.posterUrl ? (
                  <img
                    src={m.posterUrl}
                    alt={m.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover/movie:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 p-3 text-center">
                    <Film className="w-7 h-7 mb-1.5 opacity-60" />
                    <span className="text-[11px] font-medium line-clamp-2">
                      {m.title}
                    </span>
                  </div>
                )}

                <div className="absolute inset-0 bg-black/0 group-hover/movie:bg-black/45 transition-colors flex items-center justify-center">
                  <span className="opacity-0 group-hover/movie:opacity-100 transition-opacity inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E50914] text-white text-xs font-semibold shadow-lg">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Play
                  </span>
                </div>

                {m.rating > 0 && (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono font-semibold backdrop-blur-xs">
                    <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                    {m.rating}
                  </span>
                )}
              </div>

              <div className="p-2.5 space-y-0.5 flex-1 flex flex-col justify-between">
                <h4 className="font-semibold text-xs text-zinc-900 dark:text-white line-clamp-2 leading-snug">
                  {m.title}
                </h4>
                <p className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                  {m.releaseYear || "TBA"}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Pagination & Attribution */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
          Catalog &amp; trailers powered by{" "}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-zinc-600 dark:hover:text-zinc-300"
          >
            TMDB
          </a>
          .
        </p>

        {configured && movies.length > 0 && totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="text-[11px] font-mono text-zinc-500">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Movie Player & Details Modal */}
      {activeMovieId !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setActiveMovieId(null)}
        >
          <div
            className="w-full max-w-4xl rounded-2xl border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#141519] text-zinc-900 dark:text-white shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h3 className="font-semibold text-base truncate">
                  {movieDetail?.title || "Loading movie…"}
                </h3>
                {movieDetail?.tagline && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {movieDetail.tagline}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close movie player"
                onClick={() => setActiveMovieId(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              {detailLoading ? (
                <div className="space-y-4">
                  <div className="aspect-video w-full rounded-xl bg-zinc-200 dark:bg-white/[0.06] animate-pulse" />
                  <div className="h-4 bg-zinc-200 dark:bg-white/[0.06] rounded w-2/3 animate-pulse" />
                </div>
              ) : detailError ? (
                <p className="text-xs text-rose-500">{detailError}</p>
              ) : movieDetail ? (
                <>
                  {/* Player */}
                  <div className="space-y-2.5">
                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-black relative">
                      {selectedVideo ? (
                        <iframe
                          key={selectedVideo.id}
                          src={selectedVideo.embedUrl}
                          title={selectedVideo.name}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : movieDetail.backdropUrl ? (
                        <div className="relative w-full h-full">
                          <img
                            src={movieDetail.backdropUrl}
                            alt={movieDetail.title}
                            className="w-full h-full object-cover opacity-45"
                          />
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-4 text-center">
                            <Film className="w-9 h-9 mb-2 opacity-80" />
                            <p className="text-sm font-semibold">
                              No trailer video available on TMDB for this movie
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 p-4 text-center">
                          <Film className="w-9 h-9 mb-2 opacity-60" />
                          <p className="text-sm font-medium">
                            No trailer video available on TMDB
                          </p>
                        </div>
                      )}
                    </div>

                    {selectedVideo && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {movieDetail.videos.slice(0, 6).map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setSelectedVideo(v)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                                selectedVideo.id === v.id
                                  ? "bg-[#E50914] text-white border-[#E50914]"
                                  : "border-zinc-200 dark:border-white/[0.1] bg-zinc-50 dark:bg-[#17181E] text-zinc-600 dark:text-zinc-300"
                              }`}
                            >
                              ▶ {v.type}: {v.name}
                            </button>
                          ))}
                        </div>
                        <a
                          href={selectedVideo.watchUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#E50914] hover:underline shrink-0"
                        >
                          Open on {selectedVideo.site} <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}

                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      TMDB provides official trailers &amp; clips; full-length feature streams require a licensed provider below or your own hosted video source.
                    </p>
                  </div>

                  {/* Metadata */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {movieDetail.releaseYear && (
                        <span className="px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-white/[0.07] font-mono text-zinc-700 dark:text-zinc-200">
                          {movieDetail.releaseYear}
                        </span>
                      )}
                      {movieDetail.runtime && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-white/[0.07] font-mono text-zinc-700 dark:text-zinc-200">
                          <Clock className="w-3.5 h-3.5" />
                          {movieDetail.runtime}m
                        </span>
                      )}
                      {movieDetail.rating > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/15 font-mono text-amber-700 dark:text-amber-300">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          {movieDetail.rating} / 10
                        </span>
                      )}
                      {movieDetail.genres.map((g) => (
                        <span
                          key={g.id}
                          className="px-2.5 py-1 rounded-full bg-[#E50914]/10 text-[#E50914] font-medium"
                        >
                          {g.name}
                        </span>
                      ))}
                    </div>

                    {movieDetail.overview && (
                      <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {movieDetail.overview}
                      </p>
                    )}
                  </div>

                  {/* Watch Providers */}
                  {movieDetail.watchProviders &&
                    (movieDetail.watchProviders.flatrate.length > 0 ||
                      movieDetail.watchProviders.rent.length > 0 ||
                      movieDetail.watchProviders.buy.length > 0) && (
                      <div className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            Where to Watch ({movieDetail.watchProviders.region})
                          </h4>
                          {movieDetail.watchProviders.link && (
                            <a
                              href={movieDetail.watchProviders.link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#E50914] hover:underline"
                            >
                              TMDB Watch Page <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {[
                            ...movieDetail.watchProviders.flatrate,
                            ...movieDetail.watchProviders.rent,
                            ...movieDetail.watchProviders.buy,
                          ]
                            .filter(
                              (p, idx, arr) =>
                                arr.findIndex((x) => x.id === p.id) === idx
                            )
                            .map((provider) => (
                              <span
                                key={provider.id}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] text-xs font-medium text-zinc-700 dark:text-zinc-200"
                              >
                                {provider.logoUrl && (
                                  <img
                                    src={provider.logoUrl}
                                    alt={provider.name}
                                    className="w-4 h-4 rounded"
                                  />
                                )}
                                {provider.name}
                              </span>
                            ))}
                        </div>
                      </div>
                    )}

                  {/* Cast */}
                  {movieDetail.cast.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        Top Cast
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        {movieDetail.cast.slice(0, 5).map((person) => (
                          <div
                            key={person.id}
                            className="rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] p-2 flex items-center gap-2"
                          >
                            {person.profileUrl ? (
                              <img
                                src={person.profileUrl}
                                alt={person.name}
                                className="w-8 h-8 rounded object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded bg-zinc-200 dark:bg-zinc-800 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">
                                {person.name}
                              </p>
                              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                                {person.character}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommended */}
                  {movieDetail.recommendations.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                        More Like This
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {movieDetail.recommendations.slice(0, 4).map((rec) => (
                          <button
                            key={rec.id}
                            type="button"
                            onClick={() => openMovie(rec.id)}
                            className="text-left rounded-lg border border-zinc-200 dark:border-white/[0.08] hover:border-zinc-400 dark:hover:border-white/25 overflow-hidden bg-zinc-50 dark:bg-[#0B0C0F] transition-colors cursor-pointer"
                          >
                            <div className="aspect-[16/9] bg-zinc-800 overflow-hidden">
                              {(rec.backdropUrl || rec.posterUrl) && (
                                <img
                                  src={rec.backdropUrl || rec.posterUrl || ""}
                                  alt={rec.title}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="p-2">
                              <p className="text-xs font-semibold truncate">
                                {rec.title}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
