import { NextRequest, NextResponse } from "next/server";
import {
  isTmdbConfigured,
  normalizeTvSummary,
  RawTmdbTv,
  TmdbGenre,
  TmdbError,
  tmdbFetch,
  TvCategory,
} from "@/lib/tmdb";

export const dynamic = "force-dynamic";

interface TmdbTvListResponse {
  page: number;
  total_pages: number;
  total_results: number;
  results: RawTmdbTv[];
}

interface TmdbGenresResponse {
  genres: TmdbGenre[];
}

const CATEGORY_ENDPOINTS: Record<TvCategory, string> = {
  popular: "/tv/popular",
  top_rated: "/tv/top_rated",
  airing_today: "/tv/airing_today",
  on_the_air: "/tv/on_the_air",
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
  const category: TvCategory =
    rawCategory in CATEGORY_ENDPOINTS
      ? (rawCategory as TvCategory)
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
    const tvPromise = query
      ? tmdbFetch<TmdbTvListResponse>("/search/tv", {
          query,
          page,
          include_adult: "false",
          language: "en-US",
        })
      : genre
      ? tmdbFetch<TmdbTvListResponse>("/discover/tv", {
          with_genres: genre,
          sort_by: "popularity.desc",
          page,
          include_adult: "false",
          language: "en-US",
        })
      : tmdbFetch<TmdbTvListResponse>(CATEGORY_ENDPOINTS[category], {
          page,
          language: "en-US",
        });

    const genresPromise = tmdbFetch<TmdbGenresResponse>("/genre/tv/list", {
      language: "en-US",
    }).catch(() => ({ genres: [] }));

    const [tvData, genresData] = await Promise.all([tvPromise, genresPromise]);

    return NextResponse.json(
      {
        configured: true,
        page: tvData.page || page,
        totalPages: Math.min(tvData.total_pages || 1, 500),
        totalResults: tvData.total_results || 0,
        results: Array.isArray(tvData.results)
          ? tvData.results.map(normalizeTvSummary)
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
      { error: "Failed to fetch TV series from TMDB." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
