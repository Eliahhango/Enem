import { NextRequest, NextResponse } from "next/server";
import {
  isTmdbConfigured,
  MovieDetail,
  normalizeMovieSummary,
  normalizeVideos,
  pickWatchProviders,
  RawRegionProviders,
  RawTmdbMovie,
  RawTmdbVideo,
  TmdbError,
  tmdbFetch,
  TmdbGenre,
  tmdbImageUrl,
} from "@/lib/tmdb";

export const dynamic = "force-dynamic";

interface RawMovieDetailResponse extends RawTmdbMovie {
  tagline?: string;
  runtime?: number | null;
  genres?: TmdbGenre[];
  videos?: { results?: RawTmdbVideo[] };
  credits?: {
    cast?: Array<{
      id: number;
      name: string;
      character?: string;
      profile_path?: string | null;
    }>;
  };
  recommendations?: {
    results?: RawTmdbMovie[];
  };
  "watch/providers"?: {
    results?: Record<string, RawRegionProviders>;
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isTmdbConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        error: "TMDB_ACCESS_TOKEN is not configured on the server.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { id } = await context.params;
  if (!/^\d{1,12}$/.test(id)) {
    return NextResponse.json(
      { error: "Invalid movie ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const raw = await tmdbFetch<RawMovieDetailResponse>(`/movie/${id}`, {
      append_to_response: "videos,credits,recommendations,watch/providers",
      language: "en-US",
    });

    const summary = normalizeMovieSummary(raw);
    const videos = normalizeVideos(raw.videos?.results);
    const cast = Array.isArray(raw.credits?.cast)
      ? raw.credits.cast.slice(0, 10).map((person) => ({
          id: person.id,
          name: person.name,
          character: person.character || "",
          profileUrl: tmdbImageUrl(person.profile_path, "w185"),
        }))
      : [];
    const recommendations = Array.isArray(raw.recommendations?.results)
      ? raw.recommendations.results.slice(0, 8).map(normalizeMovieSummary)
      : [];

    const detail: MovieDetail = {
      ...summary,
      tagline: raw.tagline || "",
      runtime: typeof raw.runtime === "number" && raw.runtime > 0 ? raw.runtime : null,
      genres: Array.isArray(raw.genres) ? raw.genres : [],
      videos,
      primaryVideo: videos[0] || null,
      cast,
      recommendations,
      watchProviders: pickWatchProviders(raw["watch/providers"]?.results),
    };

    return NextResponse.json(
      { movie: detail },
      {
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    if (err instanceof TmdbError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.status, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch movie details." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
