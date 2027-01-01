import { NextRequest, NextResponse } from "next/server";
import {
  isTmdbConfigured,
  MovieCategory,
  normalizeMovieSummary,
  RawTmdbMovie,
  TmdbError,
  tmdbFetch,
  TmdbGenre,
} from "@/lib/tmdb";

export const dynamic = "force-dynamic";

interface TmdbListResponse {
  page: number;
  total_pages: number;
  total_results: number;
  results: RawTmdbMovie[];
}

interface TmdbGenresResponse {
  genres: TmdbGenre[];
}

const CATEGORY_ENDPOINTS: Record<MovieCategory, string> = {
  trending: "/trending/movie/week",
  popular: "/movie/popular",
  now_playing: "/movie/now_playing",
  top_rated: "/movie/top_rated",
  upcoming: "/movie/upcoming",
};

export async function GET(req: NextRequest) {
  if (!isTmdbConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        error: "TMDB_ACCESS_TOKEN is not configured on the server.",
        results: [],
        genres: [],
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const sp = req.nextUrl.searchParams;
  const rawCategory = sp.get("category") || "popular";
  const category: MovieCategory =
    rawCategory in CATEGORY_ENDPOINTS
      ? (rawCategory as MovieCategory)
      : "popular";
  const query = (sp.get("q") || "").trim().slice(0, 100);
  const genre = (sp.get("genre") || "").trim();
  const rawPage = Number(sp.get("page") || "1");
  const page =
    Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 500 ? rawPage : 1;

  if (genre && !/^\d{1,6}$/.test(genre)) {
    return NextResponse.json(
      { error: "Invalid genre filter." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const moviePromise = query
      ? tmdbFetch<TmdbListResponse>("/search/movie", {
          query,
          page,
          include_adult: "false",
          language: "en-US",
        })
      : genre
      ? tmdbFetch<TmdbListResponse>("/discover/movie", {
          with_genres: genre,
          sort_by: "popularity.desc",
          page,
          include_adult: "false",
          language: "en-US",
        })
      : tmdbFetch<TmdbListResponse>(CATEGORY_ENDPOINTS[category], {
          page,
          language: "en-US",
        });

    const genresPromise = tmdbFetch<TmdbGenresResponse>("/genre/movie/list", {
      language: "en-US",
    }).catch(() => ({ genres: [] }));

    const [movieData, genresData] = await Promise.all([
      moviePromise,
      genresPromise,
    ]);

    return NextResponse.json(
      {
        configured: true,
        page: movieData.page || page,
        totalPages: Math.min(movieData.total_pages || 1, 500),
        totalResults: movieData.total_results || 0,
        results: Array.isArray(movieData.results)
          ? movieData.results.map(normalizeMovieSummary)
          : [],
        genres: Array.isArray(genresData.genres) ? genresData.genres : [],
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    if (err instanceof TmdbError) {
      return NextResponse.json(
        { configured: err.code !== "tmdb_not_configured", error: err.message },
        { status: err.status, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch movies from TMDB." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
