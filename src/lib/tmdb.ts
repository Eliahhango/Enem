export type MovieCategory =
  | "trending"
  | "popular"
  | "now_playing"
  | "top_rated"
  | "upcoming";

export type TvCategory =
  | "popular"
  | "top_rated"
  | "airing_today"
  | "on_the_air";

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface MovieSummary {
  id: number;
  title: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseDate: string;
  releaseYear: string;
  rating: number;
  voteCount: number;
  genreIds: number[];
}

export interface MovieVideo {
  id: string;
  key: string;
  name: string;
  site: "YouTube" | "Vimeo";
  type: string;
  official: boolean;
  embedUrl: string;
  watchUrl: string;
}

export interface MovieCastMember {
  id: number;
  name: string;
  character: string;
  profileUrl: string | null;
}

export interface MovieWatchProviders {
  region: string;
  link: string | null;
  flatrate: Array<{ id: number; name: string; logoUrl: string | null }>;
  rent: Array<{ id: number; name: string; logoUrl: string | null }>;
  buy: Array<{ id: number; name: string; logoUrl: string | null }>;
}

export interface MovieDetail extends MovieSummary {
  tagline: string;
  runtime: number | null;
  genres: TmdbGenre[];
  videos: MovieVideo[];
  primaryVideo: MovieVideo | null;
  cast: MovieCastMember[];
  recommendations: MovieSummary[];
  watchProviders: MovieWatchProviders | null;
}

export interface TvSummary {
  id: number;
  name: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  firstAirDate: string;
  firstAirYear: string;
  rating: number;
  voteCount: number;
  genreIds: number[];
}

export interface TvEpisodeSummary {
  id: number;
  seasonNumber: number;
  episodeNumber: number;
  name: string;
  overview: string;
  airDate: string;
  stillUrl: string | null;
  runtime: number | null;
  rating: number;
}

export interface TvSeasonSummary {
  id: number;
  seasonNumber: number;
  name: string;
  overview: string;
  airDate: string;
  posterUrl: string | null;
  episodeCount: number;
}

export interface TvDetail extends TvSummary {
  tagline: string;
  genres: TmdbGenre[];
  seasons: TvSeasonSummary[];
  videos: MovieVideo[];
  primaryVideo: MovieVideo | null;
  cast: MovieCastMember[];
  recommendations: TvSummary[];
  watchProviders: MovieWatchProviders | null;
  numberOfSeasons: number;
  numberOfEpisodes: number;
  status: string;
}

export interface TvSeasonDetail extends TvSeasonSummary {
  episodes: TvEpisodeSummary[];
}

export interface RawTmdbMovie {
  id: number;
  title?: string;
  original_title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  genres?: TmdbGenre[];
}

export interface RawTmdbTv {
  id: number;
  name?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  genres?: TmdbGenre[];
  seasons?: RawTmdbSeason[];
  tagline?: string;
  status?: string;
  number_of_seasons?: number;
  number_of_episodes?: number;
}

export interface RawTmdbSeason {
  id?: number;
  season_number?: number;
  name?: string;
  overview?: string;
  air_date?: string;
  poster_path?: string | null;
  episode_count?: number;
  episodes?: RawTmdbEpisode[];
}

export interface RawTmdbEpisode {
  id?: number;
  season_number?: number;
  episode_number?: number;
  name?: string;
  overview?: string;
  air_date?: string;
  still_path?: string | null;
  runtime?: number | null;
  vote_average?: number;
}

export interface RawTmdbVideo {
  id?: string;
  key?: string;
  name?: string;
  site?: string;
  type?: string;
  official?: boolean;
}

export interface RawProviderEntry {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
}

export interface RawRegionProviders {
  link?: string;
  flatrate?: RawProviderEntry[];
  rent?: RawProviderEntry[];
  buy?: RawProviderEntry[];
}

export class TmdbError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = "tmdb_error") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const TMDB_API_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";
const SAFE_VIDEO_KEY_RE = /^[A-Za-z0-9_-]{4,64}$/;

const VIDEO_TYPE_PRIORITY: Record<string, number> = {
  Trailer: 0,
  Teaser: 1,
  Clip: 2,
  Featurette: 3,
};

const TMDB_ENV_CANDIDATES = [
  "TMDB_ACCESS_TOKEN",
  "TMDB_READ_ACCESS_TOKEN",
  "TMDB_TOKEN",
  "TMDB_BEARER_TOKEN",
  "TMDB_API_KEY",
  "TMDB_KEY",
  "MOVIE_API_KEY",
  "MOVIES_API_KEY",
  "NEXT_PUBLIC_TMDB_ACCESS_TOKEN",
  "NEXT_PUBLIC_TMDB_TOKEN",
  "NEXT_PUBLIC_TMDB_API_KEY",
] as const;

function looksLikeJwt(value: string): boolean {
  const parts = value.split(".");
  return parts.length === 3 && value.length > 40;
}

function getTmdbCredentials(): { token: string; apiKey: string } {
  let token = "";
  let apiKey = "";

  for (const envName of TMDB_ENV_CANDIDATES) {
    const raw = (process.env[envName] || "").trim().replace(/^Bearer\s+/i, "");
    if (!raw) continue;
    if (looksLikeJwt(raw)) {
      if (!token) token = raw;
    } else if (!apiKey) {
      apiKey = raw;
    }
  }

  return { token, apiKey };
}

export function isTmdbConfigured(): boolean {
  const { token, apiKey } = getTmdbCredentials();
  return Boolean(token || apiKey);
}

export function tmdbImageUrl(
  path: string | null | undefined,
  size: "w185" | "w342" | "w500" | "w780" | "w1280" = "w500"
): string | null {
  if (!path || typeof path !== "string" || !path.startsWith("/")) return null;
  return `${TMDB_IMAGE_BASE}/${size}${path}`;
}

async function performTmdbRequest(
  endpoint: string,
  params: Record<string, string | number | undefined>,
  auth: { bearer?: string; apiKey?: string }
): Promise<Response> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }
  if (auth.apiKey) {
    search.set("api_key", auth.apiKey);
  }

  const qs = search.toString();
  const url = `${TMDB_API_BASE}${endpoint}${qs ? `?${qs}` : ""}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (auth.bearer) {
    headers.Authorization = `Bearer ${auth.bearer}`;
  }

  try {
    return await fetch(url, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new TmdbError("Unable to reach TMDB API.", 502, "tmdb_unreachable");
  }
}

export async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string | number | undefined> = {}
): Promise<T> {
  const { token, apiKey } = getTmdbCredentials();
  if (!token && !apiKey) {
    throw new TmdbError(
      "TMDB_ACCESS_TOKEN is not configured in environment variables.",
      503,
      "tmdb_not_configured"
    );
  }
  if (!endpoint.startsWith("/") || endpoint.includes("..")) {
    throw new TmdbError("Invalid TMDB endpoint.", 400, "invalid_tmdb_endpoint");
  }

  let response = token
    ? await performTmdbRequest(endpoint, params, { bearer: token })
    : await performTmdbRequest(endpoint, params, { apiKey });

  if (response.status === 401 && token && apiKey) {
    response = await performTmdbRequest(endpoint, params, { apiKey });
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => null);
    const msg =
      typeof errBody?.status_message === "string"
        ? errBody.status_message
        : `TMDB returned status ${response.status}.`;
    const status =
      response.status === 404 ? 404 : response.status === 401 ? 502 : response.status;
    throw new TmdbError(msg, status, "tmdb_upstream_error");
  }

  return (await response.json()) as T;
}

export function normalizeMovieSummary(raw: RawTmdbMovie): MovieSummary {
  const releaseDate = typeof raw.release_date === "string" ? raw.release_date : "";
  return {
    id: raw.id,
    title: raw.title || raw.original_title || "Untitled",
    overview: raw.overview || "",
    posterUrl: tmdbImageUrl(raw.poster_path, "w500"),
    backdropUrl: tmdbImageUrl(raw.backdrop_path, "w1280"),
    releaseDate,
    releaseYear: releaseDate ? releaseDate.slice(0, 4) : "",
    rating:
      typeof raw.vote_average === "number"
        ? Number(raw.vote_average.toFixed(1))
        : 0,
    voteCount: typeof raw.vote_count === "number" ? raw.vote_count : 0,
    genreIds: Array.isArray(raw.genre_ids)
      ? raw.genre_ids
      : Array.isArray(raw.genres)
      ? raw.genres.map((g) => g.id)
      : [],
  };
}

export function normalizeTvSummary(raw: RawTmdbTv): TvSummary {
  const firstAirDate =
    typeof raw.first_air_date === "string" ? raw.first_air_date : "";
  return {
    id: raw.id,
    name: raw.name || raw.original_name || "Untitled Series",
    overview: raw.overview || "",
    posterUrl: tmdbImageUrl(raw.poster_path, "w500"),
    backdropUrl: tmdbImageUrl(raw.backdrop_path, "w1280"),
    firstAirDate,
    firstAirYear: firstAirDate ? firstAirDate.slice(0, 4) : "",
    rating:
      typeof raw.vote_average === "number"
        ? Number(raw.vote_average.toFixed(1))
        : 0,
    voteCount: typeof raw.vote_count === "number" ? raw.vote_count : 0,
    genreIds: Array.isArray(raw.genre_ids)
      ? raw.genre_ids
      : Array.isArray(raw.genres)
      ? raw.genres.map((genre) => genre.id)
      : [],
  };
}

export function normalizeTvSeason(raw: RawTmdbSeason): TvSeasonSummary {
  const seasonNumber =
    typeof raw.season_number === "number" ? raw.season_number : 0;
  return {
    id: typeof raw.id === "number" ? raw.id : seasonNumber,
    seasonNumber,
    name: raw.name || `Season ${seasonNumber}`,
    overview: raw.overview || "",
    airDate: typeof raw.air_date === "string" ? raw.air_date : "",
    posterUrl: tmdbImageUrl(raw.poster_path, "w500"),
    episodeCount:
      typeof raw.episode_count === "number"
        ? raw.episode_count
        : Array.isArray(raw.episodes)
        ? raw.episodes.length
        : 0,
  };
}

export function normalizeTvEpisode(
  raw: RawTmdbEpisode,
  fallbackSeason = 1
): TvEpisodeSummary {
  const episodeNumber =
    typeof raw.episode_number === "number" ? raw.episode_number : 0;
  const seasonNumber =
    typeof raw.season_number === "number" ? raw.season_number : fallbackSeason;
  return {
    id:
      typeof raw.id === "number" ? raw.id : seasonNumber * 10000 + episodeNumber,
    seasonNumber,
    episodeNumber,
    name: raw.name || `Episode ${episodeNumber}`,
    overview: raw.overview || "",
    airDate: typeof raw.air_date === "string" ? raw.air_date : "",
    stillUrl: tmdbImageUrl(raw.still_path, "w780"),
    runtime:
      typeof raw.runtime === "number" && raw.runtime > 0 ? raw.runtime : null,
    rating:
      typeof raw.vote_average === "number"
        ? Number(raw.vote_average.toFixed(1))
        : 0,
  };
}

export function normalizeVideos(rawList: RawTmdbVideo[] | undefined): MovieVideo[] {
  if (!Array.isArray(rawList)) return [];
  const normalized: MovieVideo[] = [];

  for (const v of rawList) {
    if (
      (v.site !== "YouTube" && v.site !== "Vimeo") ||
      typeof v.key !== "string" ||
      !SAFE_VIDEO_KEY_RE.test(v.key)
    ) {
      continue;
    }

    const embedUrl =
      v.site === "YouTube"
        ? `https://www.youtube-nocookie.com/embed/${v.key}?autoplay=1&rel=0`
        : `https://player.vimeo.com/video/${v.key}?autoplay=1`;
    const watchUrl =
      v.site === "YouTube"
        ? `https://www.youtube.com/watch?v=${v.key}`
        : `https://vimeo.com/${v.key}`;

    normalized.push({
      id: v.id || `${v.site}_${v.key}`,
      key: v.key,
      name: v.name || v.type || "Video",
      site: v.site,
      type: v.type || "Video",
      official: Boolean(v.official),
      embedUrl,
      watchUrl,
    });
  }

  return normalized.sort((a, b) => {
    const aRank = VIDEO_TYPE_PRIORITY[a.type] ?? 99;
    const bRank = VIDEO_TYPE_PRIORITY[b.type] ?? 99;
    if (aRank !== bRank) return aRank - bRank;
    if (a.official !== b.official) return a.official ? -1 : 1;
    if (a.site !== b.site) return a.site === "YouTube" ? -1 : 1;
    return 0;
  });
}

export function pickWatchProviders(
  results: Record<string, RawRegionProviders> | undefined
): MovieWatchProviders | null {
  if (!results || typeof results !== "object") return null;
  const preferredOrder = ["TZ", "KE", "US", "GB"];
  const region =
    preferredOrder.find((code) => results[code]) || Object.keys(results)[0];
  if (!region || !results[region]) return null;

  const entry = results[region];
  const mapProviders = (list?: RawProviderEntry[]) =>
    Array.isArray(list)
      ? list.slice(0, 6).map((p) => ({
          id: p.provider_id,
          name: p.provider_name,
          logoUrl: tmdbImageUrl(p.logo_path, "w185"),
        }))
      : [];

  return {
    region,
    link: typeof entry.link === "string" ? entry.link : null,
    flatrate: mapProviders(entry.flatrate),
    rent: mapProviders(entry.rent),
    buy: mapProviders(entry.buy),
  };
}
