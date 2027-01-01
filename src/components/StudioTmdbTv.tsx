"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Clock,
  ExternalLink,
  Film,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  Search,
  SlidersHorizontal,
  Star,
  Tv,
  X,
} from "lucide-react";
import { ResolvedStreamPlayer } from "@/components/ResolvedStreamPlayer";
import type {
  MovieVideo,
  TmdbGenre,
  TvCategory,
  TvDetail,
  TvEpisodeSummary,
  TvSeasonDetail,
  TvSummary,
} from "@/lib/tmdb";

const CATEGORIES: Array<{ id: TvCategory; label: string }> = [
  { id: "popular", label: "Popular" },
  { id: "top_rated", label: "Top Rated" },
  { id: "airing_today", label: "Airing Today" },
  { id: "on_the_air", label: "On The Air" },
];

type PlayerTab = "episode" | "trailer" | "providers";

export function StudioTmdbTv() {
  const [series, setSeries] = useState<TvSummary[]>([]);
  const [genres, setGenres] = useState<TmdbGenre[]>([]);
  const [showGenres, setShowGenres] = useState(false);
  const [category, setCategory] = useState<TvCategory>("popular");
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [error, setError] = useState("");

  const [activeSeriesId, setActiveSeriesId] = useState<number | null>(null);
  const [detail, setDetail] = useState<TvDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [seasonDetail, setSeasonDetail] = useState<TvSeasonDetail | null>(null);
  const [seasonLoading, setSeasonLoading] = useState(false);
  const [seasonError, setSeasonError] = useState("");
  const [selectedEpisode, setSelectedEpisode] =
    useState<TvEpisodeSummary | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<MovieVideo | null>(null);
  const [playerTab, setPlayerTab] = useState<PlayerTab>("episode");
  const [theaterWide, setTheaterWide] = useState(false);
  const [portalMounted, setPortalMounted] = useState(false);

  useEffect(() => {
    setPortalMounted(true);
  }, []);

  useEffect(() => {
    if (activeSeriesId === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeSeriesId]);

  useEffect(() => {
    if (activeSeriesId === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveSeriesId(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSeriesId]);

  const loadSeries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        category,
        page: String(page),
      });
      if (activeQuery) params.set("q", activeQuery);
      if (selectedGenre && !activeQuery) {
        params.set("genre", String(selectedGenre));
      }

      const res = await fetch(`/api/tv?${params.toString()}`);
      const data = await res.json();
      if (res.status === 503 && data.configured === false) {
        setConfigured(false);
        setSeries([]);
        setError(data.error || "TMDB is not configured.");
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "Unable to fetch TV series.");
      }
      setConfigured(true);
      setSeries(Array.isArray(data.results) ? data.results : []);
      if (Array.isArray(data.genres) && data.genres.length > 0) {
        setGenres(data.genres);
      }
      setTotalPages(Math.max(1, Number(data.totalPages) || 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load TV series."
      );
    } finally {
      setLoading(false);
    }
  }, [activeQuery, category, page, selectedGenre]);

  useEffect(() => {
    loadSeries();
  }, [loadSeries]);

  useEffect(() => {
    if (!detail || activeSeriesId === null) return;
    let alive = true;
    setSeasonLoading(true);
    setSeasonError("");
    setSeasonDetail(null);
    setSelectedEpisode(null);
    setSelectedVideo(null);

    fetch(`/api/tv/${detail.id}/season/${selectedSeason}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Unable to load episodes.");
        }
        return data.season as TvSeasonDetail;
      })
      .then((season) => {
        if (!alive) return;
        setSeasonDetail(season);
        const firstEpisode = season?.episodes?.[0] || null;
        setSelectedEpisode(firstEpisode);
        if (firstEpisode) {
          setPlayerTab("episode");
        } else if (detail.primaryVideo) {
          setPlayerTab("trailer");
        }
      })
      .catch((err) => {
        if (!alive) return;
        setSeasonError(
          err instanceof Error ? err.message : "Unable to load episodes."
        );
      })
      .finally(() => {
        if (alive) setSeasonLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [detail, activeSeriesId, selectedSeason]);

  const openSeries = useCallback(async (id: number) => {
    setActiveSeriesId(id);
    setDetail(null);
    setDetailError("");
    setSeasonDetail(null);
    setSeasonError("");
    setSelectedEpisode(null);
    setSelectedVideo(null);
    setSelectedSeason(1);
    setTheaterWide(false);
    setDetailLoading(true);

    try {
      const res = await fetch(`/api/tv/${id}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load TV series details.");
      }
      const tv: TvDetail = data.tv;
      setDetail(tv);
      setSelectedVideo(tv.primaryVideo || null);
      const firstSeason =
        tv.seasons.find((season) => season.seasonNumber > 0)?.seasonNumber ||
        tv.seasons[0]?.seasonNumber ||
        1;
      setSelectedSeason(firstSeason);
      setPlayerTab(tv.primaryVideo ? "trailer" : "episode");
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Failed to load TV series details."
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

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

  function selectCategory(next: TvCategory) {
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

  const hasProviders = Boolean(
    detail?.watchProviders &&
      (detail.watchProviders.flatrate.length > 0 ||
        detail.watchProviders.rent.length > 0 ||
        detail.watchProviders.buy.length > 0)
  );

  const seasonList = detail
    ? detail.seasons.filter((season) => season.seasonNumber > 0)
    : [];

  return (
    <div className="space-y-5">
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

        <form
          onSubmit={handleSearch}
          className="flex items-center gap-2 w-full sm:w-auto"
        >
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="tmdb-tv-search"
              name="tmdb-tv-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search TV series…"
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

      {!configured && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1">
          <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
            TMDB API Token Not Configured
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-200/80">
            Add <code>TMDB_ACCESS_TOKEN</code> in Vercel Environment
            Variables and redeploy.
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
      ) : configured && series.length === 0 && !error ? (
        <div className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] p-8 text-center text-xs text-zinc-500">
          No TV series matched your filter.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {series.map((show) => (
            <button
              key={show.id}
              type="button"
              onClick={() => openSeries(show.id)}
              className="group/tv text-left rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] overflow-hidden hover:border-zinc-400 dark:hover:border-white/30 hover:-translate-y-0.5 hover:shadow-lg transition-all flex flex-col cursor-pointer"
            >
              <div className="relative aspect-[2/3] w-full bg-zinc-900 overflow-hidden">
                {show.posterUrl ? (
                  <img
                    src={show.posterUrl}
                    alt={show.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover/tv:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 p-3 text-center">
                    <Tv className="w-7 h-7 mb-1.5 opacity-60" />
                    <span className="text-[11px] font-medium line-clamp-2">
                      {show.name}
                    </span>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-80 group-hover/tv:opacity-100 transition-opacity" />

                <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-black/65 text-zinc-200 text-[9px] font-mono uppercase backdrop-blur-xs">
                    TV
                  </span>
                  {show.rating > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono font-semibold backdrop-blur-xs">
                      <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                      {show.rating}
                    </span>
                  )}
                </div>

                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="opacity-0 group-hover/tv:opacity-100 scale-90 group-hover/tv:scale-100 transition-all w-11 h-11 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-xl">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </div>
              </div>

              <div className="p-2.5 space-y-0.5 flex-1 flex flex-col justify-between">
                <h4 className="font-semibold text-xs text-zinc-900 dark:text-white line-clamp-2 leading-snug">
                  {show.name}
                </h4>
                <p className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                  {show.firstAirYear || "TBA"}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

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
          . Episodes stream automatically in the Cinema Player.
        </p>

        {configured && series.length > 0 && totalPages > 1 && (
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

      {portalMounted &&
        activeSeriesId !== null &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
            onClick={() => setActiveSeriesId(null)}
          >
            <div
              className={`w-full ${
                theaterWide ? "max-w-[1440px]" : "max-w-5xl"
              } h-[100dvh] sm:h-auto sm:max-h-[94vh] sm:rounded-2xl border-0 sm:border border-white/[0.1] bg-[#0B0C0F] text-white shadow-2xl overflow-hidden my-auto flex flex-col transition-all duration-200`}
              onClick={(e) => e.stopPropagation()}
            >
              <header className="px-4 sm:px-6 py-3 border-b border-white/[0.08] bg-[#111216] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#E50914] shrink-0" />
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm sm:text-base text-white truncate">
                      {detail?.name || "Loading Cinema Player…"}
                    </h3>
                    {detail?.tagline && (
                      <p className="text-[11px] text-zinc-400 truncate">
                        {detail.tagline}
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
                    onClick={() => setActiveSeriesId(null)}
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
                ) : detail ? (
                  <>
                    <div className="px-4 sm:px-6 py-2.5 border-b border-white/[0.07] bg-[#0E1015] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPlayerTab("episode")}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            playerTab === "episode"
                              ? "bg-[#E50914] text-white"
                              : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.1]"
                          }`}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>
                            {selectedEpisode
                              ? `Play S${selectedEpisode.seasonNumber}E${selectedEpisode.episodeNumber}`
                              : "Full Episode"}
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
                            Trailers &amp; Clips ({detail.videos.length})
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

                      <span className="text-[11px] font-mono text-zinc-400">
                        {detail.numberOfSeasons} Season
                        {detail.numberOfSeasons === 1 ? "" : "s"} ·{" "}
                        {detail.numberOfEpisodes} Episodes
                      </span>
                    </div>

                    <div className="w-full aspect-video bg-black relative border-b border-white/[0.07]">
                      {playerTab === "episode" ? (
                        selectedEpisode ? (
                          <ResolvedStreamPlayer
                            type="tv"
                            tmdbId={detail.id}
                            season={selectedEpisode.seasonNumber}
                            episode={selectedEpisode.episodeNumber}
                            title={`${detail.name} S${selectedEpisode.seasonNumber}E${selectedEpisode.episodeNumber}`}
                            poster={selectedEpisode.stillUrl || detail.backdropUrl}
                          />
                        ) : seasonLoading ? (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-black text-zinc-400">
                            <Loader2 className="w-6 h-6 animate-spin text-[#E50914]" />
                            <span className="text-xs">Loading episodes…</span>
                          </div>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-black p-6 text-center">
                            <Tv className="w-9 h-9 text-zinc-600" />
                            <p className="text-sm font-medium text-white">
                              {seasonError || "No episodes available for this season"}
                            </p>
                            <p className="text-xs text-zinc-400">
                              Choose another season or retry from the episode list.
                            </p>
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
                              No trailer available on TMDB for this series
                            </p>
                          </div>
                        )
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[#0B0C0F]">
                          <div className="max-w-lg w-full space-y-4 text-center">
                            <p className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                              Official Streaming Availability (
                              {detail.watchProviders?.region})
                            </p>
                            <div className="flex flex-wrap justify-center gap-2.5">
                              {detail.watchProviders &&
                                [
                                  ...detail.watchProviders.flatrate,
                                  ...detail.watchProviders.rent,
                                  ...detail.watchProviders.buy,
                                ]
                                  .filter(
                                    (provider, idx, arr) =>
                                      arr.findIndex(
                                        (item) => item.id === provider.id
                                      ) === idx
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
                            {detail.watchProviders?.link && (
                              <a
                                href={detail.watchProviders.link}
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

                    <div className="p-5 sm:p-6 space-y-6">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-8 space-y-4">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            {detail.firstAirYear && (
                              <span className="px-2.5 py-0.5 rounded bg-white/[0.08] font-mono text-zinc-200">
                                {detail.firstAirYear}
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded bg-white/[0.08] font-mono text-zinc-200">
                              {detail.status}
                            </span>
                            {detail.rating > 0 && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-500/15 font-mono text-amber-300">
                                <Star className="w-3 h-3 fill-amber-300" />
                                {detail.rating} / 10
                              </span>
                            )}
                            {detail.genres.map((genre) => (
                              <span
                                key={genre.id}
                                className="px-2.5 py-0.5 rounded-full bg-[#E50914]/15 text-[#ff6b72] font-medium"
                              >
                                {genre.name}
                              </span>
                            ))}
                          </div>
                          {detail.overview && (
                            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                              {detail.overview}
                            </p>
                          )}
                        </div>

                        {detail.cast.length > 0 && (
                          <div className="lg:col-span-4 space-y-2.5">
                            <h4 className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                              Top Cast
                            </h4>
                            <div className="grid grid-cols-2 gap-2">
                              {detail.cast.slice(0, 4).map((person) => (
                                <div
                                  key={person.id}
                                  className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 flex items-center gap-2"
                                >
                                  {person.profileUrl ? (
                                    <img
                                      src={person.profileUrl}
                                      alt={person.name}
                                      className="w-8 h-8 rounded-lg object-cover shrink-0"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-lg bg-white/[0.08] shrink-0" />
                                  )}
                                  <div className="min-w-0">
                                    <p className="text-[11px] font-semibold text-white truncate">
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

                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                            Episodes
                          </h4>
                          {seasonList.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {seasonList.map((season) => (
                                <button
                                  key={season.seasonNumber}
                                  type="button"
                                  onClick={() => {
                                    setSelectedSeason(season.seasonNumber);
                                    setSelectedEpisode(null);
                                    setPlayerTab("episode");
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                    selectedSeason === season.seasonNumber
                                      ? "bg-white text-[#090A0D] font-semibold"
                                      : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]"
                                  }`}
                                >
                                  Season {season.seasonNumber}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {seasonLoading ? (
                          <div className="flex items-center gap-2 text-xs text-zinc-400 py-4">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Loading episodes…</span>
                          </div>
                        ) : seasonError ? (
                          <p className="text-xs text-rose-400">{seasonError}</p>
                        ) : seasonDetail && seasonDetail.episodes.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {seasonDetail.episodes.map((episode) => {
                              const active =
                                selectedEpisode?.seasonNumber ===
                                  episode.seasonNumber &&
                                selectedEpisode?.episodeNumber ===
                                  episode.episodeNumber;
                              return (
                                <button
                                  key={episode.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedEpisode(episode);
                                    setPlayerTab("episode");
                                  }}
                                  className={`text-left rounded-xl border overflow-hidden transition-colors cursor-pointer ${
                                    active
                                      ? "border-[#E50914] bg-[#E50914]/10"
                                      : "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06]"
                                  }`}
                                >
                                  <div className="flex gap-3 p-2.5">
                                    <div className="w-28 aspect-video rounded-lg overflow-hidden bg-black shrink-0 relative">
                                      {episode.stillUrl ? (
                                        <img
                                          src={episode.stillUrl}
                                          alt={episode.name}
                                          loading="lazy"
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                          <Tv className="w-5 h-5" />
                                        </div>
                                      )}
                                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-mono text-white">
                                        E{String(episode.episodeNumber).padStart(2, "0")}
                                      </span>
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <p className="text-xs font-semibold text-white line-clamp-1">
                                        {episode.name}
                                      </p>
                                      <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                                        {episode.airDate && (
                                          <span>{episode.airDate}</span>
                                        )}
                                        {episode.runtime && (
                                          <span className="inline-flex items-center gap-1">
                                            <Clock className="w-2.5 h-2.5" />
                                            {episode.runtime}m
                                          </span>
                                        )}
                                      </div>
                                      {episode.overview && (
                                        <p className="text-[10px] text-zinc-400 line-clamp-2 leading-relaxed">
                                          {episode.overview}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-500">
                            No episodes found for Season {selectedSeason}.
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {detail.videos.length > 0 && (
                          <div className="space-y-2.5">
                            <h4 className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                              Trailers &amp; Clips
                            </h4>
                            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                              {detail.videos.slice(0, 6).map((video) => {
                                const active =
                                  playerTab === "trailer" &&
                                  selectedVideo?.id === video.id;
                                return (
                                  <button
                                    key={video.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedVideo(video);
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
                                        {video.name}
                                      </span>
                                    </div>
                                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/40 text-zinc-300 shrink-0">
                                      {video.type}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {detail.recommendations.length > 0 && (
                          <div className="space-y-2.5">
                            <h4 className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                              More Like This
                            </h4>
                            <div className="grid grid-cols-2 gap-2.5">
                              {detail.recommendations.slice(0, 4).map((rec) => (
                                <button
                                  key={rec.id}
                                  type="button"
                                  onClick={() => openSeries(rec.id)}
                                  className="group/rec text-left rounded-xl border border-white/[0.08] hover:border-white/30 overflow-hidden bg-white/[0.03] transition-all cursor-pointer"
                                >
                                  <div className="aspect-[16/9] bg-zinc-900 overflow-hidden relative">
                                    {(rec.backdropUrl || rec.posterUrl) && (
                                      <img
                                        src={rec.backdropUrl || rec.posterUrl || ""}
                                        alt={rec.name}
                                        className="w-full h-full object-cover group-hover/rec:scale-105 transition-transform duration-300"
                                      />
                                    )}
                                    <div className="absolute inset-0 bg-black/25 group-hover/rec:bg-black/10 transition-colors" />
                                  </div>
                                  <div className="p-2">
                                    <p className="text-xs font-medium text-white truncate">
                                      {rec.name}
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
