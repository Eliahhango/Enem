"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  Tv,
  Upload,
  X,
} from "lucide-react";
import { CinemaVideoPlayer } from "@/components/CinemaVideoPlayer";
import type {
  MovieCategory,
  MovieDetail,
  MovieSummary,
  MovieVideo,
  TmdbGenre,
} from "@/lib/tmdb";
import type { EnemMovieStream } from "@/lib/types";

const CATEGORIES: Array<{ id: MovieCategory; label: string }> = [
  { id: "popular", label: "Popular" },
  { id: "trending", label: "Trending" },
  { id: "now_playing", label: "Now Playing" },
  { id: "top_rated", label: "Top Rated" },
  { id: "upcoming", label: "Upcoming" },
];

type PlayerTab = "movie" | "trailer" | "providers";

export function StudioTmdbMovies() {
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [genres, setGenres] = useState<TmdbGenre[]>([]);
  const [showGenres, setShowGenres] = useState(false);
  const [category, setCategory] = useState<MovieCategory>("popular");
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [streams, setStreams] = useState<Record<string, EnemMovieStream>>({});
  const [signedIn, setSignedIn] = useState(false);

  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [error, setError] = useState("");

  // Cinema Player Modal State
  const [activeMovieId, setActiveMovieId] = useState<number | null>(null);
  const [movieDetail, setMovieDetail] = useState<MovieDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [selectedVideo, setSelectedVideo] = useState<MovieVideo | null>(null);
  const [playerTab, setPlayerTab] = useState<PlayerTab>("trailer");
  const [theaterWide, setTheaterWide] = useState(false);

  // Attach Full Movie Stream Form State
  const [showAttachForm, setShowAttachForm] = useState(false);
  const [streamUrlInput, setStreamUrlInput] = useState("");
  const [streamQualityInput, setStreamQualityInput] = useState("1080p HD");
  const [savingStream, setSavingStream] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [streamStatusMsg, setStreamStatusMsg] = useState("");
  const [streamErrorMsg, setStreamErrorMsg] = useState("");
  const [portalMounted, setPortalMounted] = useState(false);

  useEffect(() => {
    setPortalMounted(true);
  }, []);

  useEffect(() => {
    if (activeMovieId === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeMovieId]);

  const loadMoviesAndStreams = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        category,
        page: String(page),
      });
      if (activeQuery) params.set("q", activeQuery);
      if (selectedGenre && !activeQuery) params.set("genre", String(selectedGenre));

      const [moviesRes, streamsRes] = await Promise.all([
        fetch(`/api/movies?${params.toString()}`),
        fetch("/api/movies/streams", { cache: "no-store" }).catch(() => null),
      ]);

      if (streamsRes && streamsRes.ok) {
        const sData = await streamsRes.json();
        setStreams(sData.streams || {});
        setSignedIn(Boolean(sData.signedIn));
      }

      const data = await moviesRes.json();
      if (moviesRes.status === 503 && data.configured === false) {
        setConfigured(false);
        setMovies([]);
        setError(data.error || "TMDB is not configured.");
        return;
      }

      if (!moviesRes.ok) {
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
    loadMoviesAndStreams();
  }, [loadMoviesAndStreams]);

  const openMovie = useCallback(
    async (id: number) => {
      setActiveMovieId(id);
      setMovieDetail(null);
      setSelectedVideo(null);
      setDetailError("");
      setStreamStatusMsg("");
      setStreamErrorMsg("");
      setShowAttachForm(false);
      setDetailLoading(true);

      const linked = streams[String(id)];
      setStreamUrlInput(linked?.streamUrl || "");
      setStreamQualityInput(linked?.quality || "1080p HD");

      try {
        const res = await fetch(`/api/movies/${id}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load movie details.");
        }
        const detail: MovieDetail = data.movie;
        setMovieDetail(detail);
        setSelectedVideo(detail.primaryVideo || null);

        if (linked) {
          setPlayerTab("movie");
        } else if (detail.primaryVideo) {
          setPlayerTab("trailer");
        } else {
          setPlayerTab("movie");
        }
      } catch (err) {
        setDetailError(
          err instanceof Error ? err.message : "Failed to load movie details."
        );
      } finally {
        setDetailLoading(false);
      }
    },
    [streams]
  );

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

  async function saveStreamUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!movieDetail || savingStream) return;
    setSavingStream(true);
    setStreamErrorMsg("");
    setStreamStatusMsg("");
    try {
      const res = await fetch("/api/movies/streams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId: String(movieDetail.id),
          title: movieDetail.title,
          streamUrl: streamUrlInput.trim(),
          quality: streamQualityInput.trim() || "HD",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to save movie stream.");
      }
      setStreams(data.streams || {});
      setPlayerTab("movie");
      setShowAttachForm(false);
      setStreamStatusMsg("Full movie stream linked and ready to play.");
    } catch (err) {
      setStreamErrorMsg(
        err instanceof Error ? err.message : "Unable to save movie stream."
      );
    } finally {
      setSavingStream(false);
    }
  }

  async function removeLinkedStream(movieId: number) {
    setStreamErrorMsg("");
    setStreamStatusMsg("");
    const res = await fetch(
      `/api/movies/streams?movieId=${encodeURIComponent(String(movieId))}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      const data = await res.json();
      setStreams(data.streams || {});
      setStreamUrlInput("");
      if (selectedVideo) setPlayerTab("trailer");
    }
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !movieDetail) return;
    setUploadingVideo(true);
    setStreamErrorMsg("");
    setStreamStatusMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadData.error || "Video upload failed.");
      }
      const streamUrl = `${uploadData.url}&inline=1`;
      setStreamUrlInput(streamUrl);
      const saveRes = await fetch("/api/movies/streams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId: String(movieDetail.id),
          title: movieDetail.title,
          streamUrl,
          quality: "Uploaded MP4",
        }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveData.error || "Could not attach uploaded video.");
      }
      setStreams(saveData.streams || {});
      setPlayerTab("movie");
      setShowAttachForm(false);
      setStreamStatusMsg(`Uploaded & playing "${file.name}".`);
    } catch (err) {
      setStreamErrorMsg(
        err instanceof Error ? err.message : "Could not upload video file."
      );
    } finally {
      setUploadingVideo(false);
      e.target.value = "";
    }
  }

  const featuredMovie =
    !loading && configured && !activeQuery && !selectedGenre && page === 1
      ? movies[0] || null
      : null;

  const activeLinkedStream =
    activeMovieId !== null ? streams[String(activeMovieId)] || null : null;

  const hasProviders = Boolean(
    movieDetail?.watchProviders &&
      (movieDetail.watchProviders.flatrate.length > 0 ||
        movieDetail.watchProviders.rent.length > 0 ||
        movieDetail.watchProviders.buy.length > 0)
  );

  return (
    <div className="space-y-5">
      {/* Live Featured Movie Hero */}
      {featuredMovie && (
        <section className="relative rounded-2xl overflow-hidden border border-zinc-200 dark:border-white/[0.08] bg-[#0B0C0F] text-white min-h-[260px] sm:min-h-[310px] flex flex-col justify-end p-6 sm:p-9 shadow-sm">
          {featuredMovie.backdropUrl && (
            <img
              src={featuredMovie.backdropUrl}
              alt={featuredMovie.title}
              className="absolute inset-0 w-full h-full object-cover opacity-50"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#090A0D]/95 via-[#090A0D]/70 to-[#090A0D]/20"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#090A0D] via-transparent to-transparent"
          />

          <div className="relative max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider">
              <span className="px-2.5 py-0.5 rounded bg-[#E50914] text-white font-semibold">
                {streams[String(featuredMovie.id)]
                  ? "Full Movie Ready"
                  : "Featured Film"}
              </span>
              {featuredMovie.releaseYear && (
                <span className="px-2 py-0.5 rounded bg-white/10 text-zinc-200">
                  {featuredMovie.releaseYear}
                </span>
              )}
              {featuredMovie.rating > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 text-amber-300">
                  <Star className="w-3 h-3 fill-amber-300" />
                  {featuredMovie.rating}
                </span>
              )}
            </div>

            <h3 className="text-2xl sm:text-4xl font-bold tracking-tight">
              {featuredMovie.title}
            </h3>

            {featuredMovie.overview && (
              <p className="text-xs sm:text-sm text-zinc-300 line-clamp-2 leading-relaxed max-w-xl">
                {featuredMovie.overview}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => openMovie(featuredMovie.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E50914] hover:bg-[#c80812] text-white text-xs font-semibold shadow-lg transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {streams[String(featuredMovie.id)]
                    ? "Play Full Movie"
                    : "Open Cinema Player"}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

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
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#E50914] text-white"
                    : "border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {c.label}
              </button>
            );
          })}

          {genres.length > 0 && (
            <button
              type="button"
              onClick={() => setShowGenres((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                showGenres || selectedGenre !== null
                  ? "bg-zinc-900 dark:bg-white text-white dark:text-[#111215] border-transparent"
                  : "border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>
                {selectedGenre
                  ? genres.find((g) => g.id === selectedGenre)?.name || "Genre"
                  : "Genres"}
              </span>
            </button>
          )}
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="tmdb-movie-search"
              name="tmdb-movie-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search movies…"
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E50914]/40"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-lg bg-[#E50914] hover:bg-[#c80812] text-white text-xs font-semibold transition-colors cursor-pointer"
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

      {/* Collapsible Genre Strip */}
      {showGenres && genres.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-3 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519]">
          {genres.map((g) => {
            const isSelected = !activeQuery && selectedGenre === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGenre(g.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[#E50914] text-white border-[#E50914]"
                    : "border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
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
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] overflow-hidden animate-pulse"
            >
              <div className="aspect-[2/3] bg-zinc-200 dark:bg-white/[0.06]" />
              <div className="p-2.5 space-y-1.5">
                <div className="h-3 bg-zinc-200 dark:bg-white/[0.06] rounded w-3/4" />
                <div className="h-2.5 bg-zinc-100 dark:bg-white/[0.04] rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : configured && movies.length === 0 && !error ? (
        <div className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] p-8 text-center text-xs text-zinc-500">
          No movies matched your filter.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {movies.map((m) => {
            const hasFullMovie = Boolean(streams[String(m.id)]);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => openMovie(m.id)}
                className="group/movie text-left rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] overflow-hidden hover:border-zinc-400 dark:hover:border-white/30 hover:-translate-y-0.5 hover:shadow-lg transition-all flex flex-col cursor-pointer"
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

                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-80 group-hover/movie:opacity-100 transition-opacity" />

                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                    {hasFullMovie ? (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-black text-[9px] font-mono font-bold uppercase">
                        Full Movie
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-black/65 text-zinc-200 text-[9px] font-mono uppercase backdrop-blur-xs">
                        TMDB
                      </span>
                    )}
                    {m.rating > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono font-semibold backdrop-blur-xs">
                        <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                        {m.rating}
                      </span>
                    )}
                  </div>

                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="opacity-0 group-hover/movie:opacity-100 scale-90 group-hover/movie:scale-100 transition-all w-11 h-11 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-xl">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </span>
                  </div>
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
            );
          })}
        </div>
      )}

      {/* Pagination & Attribution */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
          Metadata &amp; trailers by{" "}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-zinc-600 dark:hover:text-zinc-300"
          >
            TMDB
          </a>
          . Attach MP4/HLS URLs to play full-length movies directly in Studios.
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

      {/* Full-Viewport Dark Cinema Player Overlay (Portaled to body) */}
      {portalMounted &&
        activeMovieId !== null &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
            onClick={() => setActiveMovieId(null)}
          >
            <div
              className={`w-full ${
                theaterWide ? "max-w-[1440px]" : "max-w-5xl"
              } h-[100dvh] sm:h-auto sm:max-h-[94vh] sm:rounded-2xl border-0 sm:border border-white/[0.1] bg-[#0B0C0F] text-white shadow-2xl overflow-hidden my-auto flex flex-col transition-all duration-200`}
              onClick={(e) => e.stopPropagation()}
            >
            {/* Cinema Top Bar */}
            <header className="px-4 sm:px-6 py-3 border-b border-white/[0.08] bg-[#111216] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#E50914] shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-sm sm:text-base text-white truncate">
                      {movieDetail?.title || "Loading Cinema Player…"}
                    </h3>
                    {activeLinkedStream && (
                      <span className="hidden sm:inline-flex px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono uppercase">
                        Full Movie · {activeLinkedStream.quality}
                      </span>
                    )}
                  </div>
                  {movieDetail?.tagline && (
                    <p className="text-[11px] text-zinc-400 truncate">
                      {movieDetail.tagline}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setTheaterWide((v) => !v)}
                  title={theaterWide ? "Standard view" : "Theater expand"}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.1] bg-white/[0.05] hover:bg-white/[0.1] text-xs text-zinc-200 cursor-pointer"
                >
                  {theaterWide ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                  <span>{theaterWide ? "Compact" : "Theater"}</span>
                </button>
                <button
                  type="button"
                  aria-label="Close cinema player"
                  onClick={() => setActiveMovieId(null)}
                  className="p-2 rounded-lg border border-white/[0.1] bg-white/[0.05] hover:bg-white/[0.14] text-zinc-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            <div className="overflow-y-auto flex-1">
              {detailLoading ? (
                <div className="p-6 space-y-5">
                  <div className="aspect-video w-full rounded-xl bg-white/[0.05] animate-pulse flex items-center justify-center">
                    <Loader2 className="w-7 h-7 animate-spin text-zinc-500" />
                  </div>
                  <div className="h-5 bg-white/[0.06] rounded w-1/2 animate-pulse" />
                  <div className="h-3 bg-white/[0.04] rounded w-3/4 animate-pulse" />
                </div>
              ) : detailError ? (
                <div className="p-8 text-center text-sm text-rose-400">
                  {detailError}
                </div>
              ) : movieDetail ? (
                <>
                  {/* Source Switcher Bar */}
                  <div className="px-4 sm:px-6 py-2.5 border-b border-white/[0.07] bg-[#0E1015] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPlayerTab("movie")}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          playerTab === "movie"
                            ? "bg-[#E50914] text-white"
                            : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]"
                        }`}
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>
                          {activeLinkedStream ? "Play Full Movie" : "Full Movie Source"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPlayerTab("trailer")}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          playerTab === "trailer"
                            ? "bg-white text-[#090A0D] font-semibold"
                            : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]"
                        }`}
                      >
                        <Film className="w-3 h-3" />
                        <span>
                          Trailers &amp; Clips ({movieDetail.videos.length})
                        </span>
                      </button>

                      {hasProviders && (
                        <button
                          type="button"
                          onClick={() => setPlayerTab("providers")}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            playerTab === "providers"
                              ? "bg-white text-[#090A0D] font-semibold"
                              : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]"
                          }`}
                        >
                          <Tv className="w-3 h-3" />
                          <span>Streaming Providers</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {signedIn && (
                        <button
                          type="button"
                          onClick={() => setShowAttachForm((v) => !v)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] hover:bg-white/[0.1] text-[11px] font-medium text-zinc-200 cursor-pointer"
                        >
                          <Link2 className="w-3 h-3" />
                          <span>
                            {activeLinkedStream
                              ? "Change Movie Stream"
                              : "Attach Movie File / URL"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Edge-to-Edge 16:9 Cinema Stage */}
                  <div className="w-full aspect-video bg-black relative border-b border-white/[0.07]">
                    {playerTab === "movie" ? (
                      activeLinkedStream ? (
                        <CinemaVideoPlayer
                          src={activeLinkedStream.streamUrl}
                          poster={movieDetail.backdropUrl}
                          title={movieDetail.title}
                        />
                      ) : (
                        <div className="relative w-full h-full flex items-center justify-center">
                          {movieDetail.backdropUrl && (
                            <img
                              src={movieDetail.backdropUrl}
                              alt={movieDetail.title}
                              className="absolute inset-0 w-full h-full object-cover opacity-30"
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0F] via-[#0B0C0F]/65 to-[#0B0C0F]/45" />
                          <div className="relative max-w-lg px-6 text-center space-y-4">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.08] border border-white/[0.12] text-[11px] font-mono text-zinc-200">
                              <Film className="w-3.5 h-3.5 text-[#E50914]" />
                              <span>No Full Movie Stream Linked Yet</span>
                            </div>
                            <h4 className="text-lg sm:text-xl font-semibold text-white">
                              TMDB supplies metadata &amp; trailers only
                            </h4>
                            <p className="text-xs text-zinc-300 leading-relaxed">
                              {selectedVideo
                                ? "Attach your own hosted MP4 / HLS (.m3u8) movie stream or upload a film file to play the full movie directly here, or watch the official trailer now."
                                : "Attach your own hosted MP4 / HLS (.m3u8) movie stream or upload a film file to play the full movie directly here."}
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                              {selectedVideo && (
                                <button
                                  type="button"
                                  onClick={() => setPlayerTab("trailer")}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#c80812] text-white text-xs font-semibold cursor-pointer"
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  <span>Watch Official Trailer</span>
                                </button>
                              )}
                              {signedIn && (
                                <button
                                  type="button"
                                  onClick={() => setShowAttachForm(true)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/[0.16] bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium cursor-pointer"
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>Link MP4 / HLS Stream</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    ) : playerTab === "trailer" ? (
                      selectedVideo ? (
                        <iframe
                          key={selectedVideo.id}
                          src={selectedVideo.embedUrl}
                          title={selectedVideo.name}
                          className="w-full h-full border-0 block"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 p-6 text-center space-y-2">
                          <Film className="w-10 h-10 opacity-50" />
                          <p className="text-sm font-medium text-white">
                            No trailer available on TMDB for this movie
                          </p>
                        </div>
                      )
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[#0B0C0F]">
                        <div className="max-w-lg w-full space-y-4 text-center">
                          <p className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                            Official Streaming Availability ({movieDetail.watchProviders?.region})
                          </p>
                          <div className="flex flex-wrap justify-center gap-2.5">
                            {movieDetail.watchProviders &&
                              [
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
                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/[0.12] bg-white/[0.06] text-xs font-medium text-white"
                                  >
                                    {provider.logoUrl && (
                                      <img
                                        src={provider.logoUrl}
                                        alt={provider.name}
                                        className="w-5 h-5 rounded"
                                      />
                                    )}
                                    {provider.name}
                                  </span>
                                ))}
                          </div>
                          {movieDetail.watchProviders?.link && (
                            <a
                              href={movieDetail.watchProviders.link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E50914] text-white text-xs font-semibold"
                            >
                              <span>Open Official Watch Options</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Attach / Upload Full Movie Stream Drawer */}
                  {showAttachForm && (
                    <div className="px-4 sm:px-6 py-4 border-b border-white/[0.08] bg-[#12141B] space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-white">
                          Attach Full Movie Stream for &ldquo;{movieDetail.title}&rdquo;
                        </p>
                        <button
                          type="button"
                          aria-label="Close attach stream drawer"
                          onClick={() => setShowAttachForm(false)}
                          className="text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <form onSubmit={saveStreamUrl} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <input
                          id="movie-stream-url"
                          name="movie-stream-url"
                          type="text"
                          required
                          value={streamUrlInput}
                          onChange={(e) => setStreamUrlInput(e.target.value)}
                          placeholder="https://your-cdn.com/movie.mp4 or .m3u8"
                          className="sm:col-span-7 px-3 py-2 text-xs rounded-lg border border-white/[0.12] bg-[#090A0D] text-white focus:outline-none focus:border-[#E50914]"
                        />
                        <input
                          id="movie-stream-quality"
                          name="movie-stream-quality"
                          type="text"
                          value={streamQualityInput}
                          onChange={(e) => setStreamQualityInput(e.target.value)}
                          placeholder="1080p HD"
                          className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-white/[0.12] bg-[#090A0D] text-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={savingStream}
                          className="sm:col-span-3 px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#c80812] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {savingStream ? "Saving…" : "Save & Play Movie"}
                        </button>
                      </form>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.12] bg-white/[0.05] hover:bg-white/[0.1] text-xs text-zinc-200 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {uploadingVideo
                              ? "Uploading video…"
                              : "Or upload MP4/WebM file (max 10 MB)"}
                          </span>
                          <input
                            id="movie-stream-upload"
                            name="movie-stream-upload"
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime"
                            className="hidden"
                            onChange={handleVideoUpload}
                          />
                        </label>

                        {activeLinkedStream && (
                          <button
                            type="button"
                            onClick={() => removeLinkedStream(movieDetail.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove stream</span>
                          </button>
                        )}
                      </div>

                      {streamErrorMsg && (
                        <p className="text-xs text-rose-400">{streamErrorMsg}</p>
                      )}
                    </div>
                  )}

                  {streamStatusMsg && (
                    <div className="px-4 sm:px-6 py-2 bg-emerald-500/10 border-b border-emerald-500/20 flex items-center gap-2 text-xs text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{streamStatusMsg}</span>
                    </div>
                  )}

                  {/* Below-Stage 2-Column Cinema Dock */}
                  <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left: Details & Cast */}
                    <div className="lg:col-span-7 space-y-5">
                      <div className="flex flex-col sm:flex-row gap-4">
                        {movieDetail.posterUrl && (
                          <img
                            src={movieDetail.posterUrl}
                            alt={movieDetail.title}
                            className="hidden sm:block w-28 aspect-[2/3] rounded-xl object-cover border border-white/[0.1] shrink-0"
                          />
                        )}
                        <div className="space-y-3 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            {movieDetail.releaseYear && (
                              <span className="px-2.5 py-0.5 rounded bg-white/[0.08] font-mono text-zinc-200">
                                {movieDetail.releaseYear}
                              </span>
                            )}
                            {movieDetail.runtime && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/[0.08] font-mono text-zinc-200">
                                <Clock className="w-3 h-3" />
                                {movieDetail.runtime}m
                              </span>
                            )}
                            {movieDetail.rating > 0 && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-500/15 font-mono text-amber-300">
                                <Star className="w-3 h-3 fill-amber-300" />
                                {movieDetail.rating} / 10
                              </span>
                            )}
                            {movieDetail.genres.map((g) => (
                              <span
                                key={g.id}
                                className="px-2.5 py-0.5 rounded-full bg-[#E50914]/15 text-[#ff6b72] font-medium"
                              >
                                {g.name}
                              </span>
                            ))}
                          </div>

                          {movieDetail.overview && (
                            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                              {movieDetail.overview}
                            </p>
                          )}
                        </div>
                      </div>

                      {movieDetail.cast.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                            Top Cast
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            {movieDetail.cast.slice(0, 6).map((person) => (
                              <div
                                key={person.id}
                                className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 flex items-center gap-2.5"
                              >
                                {person.profileUrl ? (
                                  <img
                                    src={person.profileUrl}
                                    alt={person.name}
                                    className="w-9 h-9 rounded-lg object-cover shrink-0"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-lg bg-white/[0.08] shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-white truncate">
                                    {person.name}
                                  </p>
                                  <p className="text-[10px] text-zinc-400 truncate">
                                    {person.character}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right: Video Playlist & More Like This */}
                    <div className="lg:col-span-5 space-y-5">
                      {movieDetail.videos.length > 0 && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h4 className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                              Trailers &amp; Clips
                            </h4>
                            {selectedVideo && (
                              <a
                                href={selectedVideo.watchUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
                              >
                                Open on {selectedVideo.site}{" "}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {movieDetail.videos.slice(0, 6).map((v) => {
                              const active =
                                playerTab === "trailer" &&
                                selectedVideo?.id === v.id;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedVideo(v);
                                    setPlayerTab("trailer");
                                  }}
                                  className={`w-full text-left px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                    active
                                      ? "bg-[#E50914]/20 border-[#E50914] text-white"
                                      : "border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07]"
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Play className="w-3 h-3 shrink-0 fill-current" />
                                    <span className="text-xs font-medium truncate">
                                      {v.name}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/40 text-zinc-300 shrink-0">
                                    {v.type}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {movieDetail.recommendations.length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                            More Like This
                          </h4>
                          <div className="grid grid-cols-2 gap-2.5">
                            {movieDetail.recommendations.slice(0, 4).map((rec) => (
                              <button
                                key={rec.id}
                                type="button"
                                onClick={() => openMovie(rec.id)}
                                className="group/rec text-left rounded-xl border border-white/[0.08] hover:border-white/30 overflow-hidden bg-white/[0.03] transition-all cursor-pointer"
                              >
                                <div className="aspect-[16/9] bg-zinc-900 overflow-hidden relative">
                                  {(rec.backdropUrl || rec.posterUrl) && (
                                    <img
                                      src={rec.backdropUrl || rec.posterUrl || ""}
                                      alt={rec.title}
                                      className="w-full h-full object-cover group-hover/rec:scale-105 transition-transform duration-300"
                                    />
                                  )}
                                  <div className="absolute inset-0 bg-black/25 group-hover/rec:bg-black/10 transition-colors" />
                                </div>
                                <div className="p-2">
                                  <p className="text-xs font-medium text-white truncate">
                                    {rec.title}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
