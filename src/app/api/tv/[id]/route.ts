import { NextRequest, NextResponse } from "next/server";
import {
  isTmdbConfigured,
  normalizeVideos,
  MovieCastMember,
  MovieVideo,
  normalizeTvSeason,
  normalizeTvSummary,
  pickWatchProviders,
  RawRegionProviders,
  RawTmdbSeason,
  RawTmdbTv,
  RawTmdbVideo,
  TmdbError,
  tmdbFetch,
  TmdbGenre,
  tmdbImageUrl,
  TvDetail,
} from "@/lib/tmdb";

export const dynamic = "force-dynamic";

interface RawTvDetailResponse extends RawTmdbTv {
  tagline?: string;
  status?: string;
  number_of_seasons?: number;
  number_of_episodes?: number;
  genres?: TmdbGenre[];
  seasons?: RawTmdbSeason[];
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
    results?: RawTmdbTv[];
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
      { error: "Invalid TV series ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const raw = await tmdbFetch<RawTvDetailResponse>(`/tv/${id}`, {
      append_to_response: "videos,credits,recommendations,watch/providers",
      language: "en-US",
    });

    const summary = normalizeTvSummary(raw);
    const videos: MovieVideo[] = normalizeVideos(raw.videos?.results);
    const cast: MovieCastMember[] = Array.isArray(raw.credits?.cast)
      ? raw.credits.cast.slice(0, 10).map((person) => ({
          id: person.id,
          name: person.name,
          character: person.character || "",
          profileUrl: tmdbImageUrl(person.profile_path, "w185"),
        }))
      : [];
    const recommendations = Array.isArray(raw.recommendations?.results)
      ? raw.recommendations.results.slice(0, 8).map(normalizeTvSummary)
      : [];
    const seasons = Array.isArray(raw.seasons)
      ? raw.seasons.map(normalizeTvSeason)
      : [];

    const detail: TvDetail = {
      ...summary,
      tagline: raw.tagline || "",
      genres: Array.isArray(raw.genres) ? raw.genres : [],
      seasons,
      videos,
      primaryVideo: videos[0] || null,
      cast,
      recommendations,
      watchProviders: pickWatchProviders(raw["watch/providers"]?.results),
      numberOfSeasons:
        typeof raw.number_of_seasons === "number" ? raw.number_of_seasons : seasons.length,
      numberOfEpisodes:
        typeof raw.number_of_episodes === "number" ? raw.number_of_episodes : 0,
      status: raw.status || "Series",
    };

    return NextResponse.json(
      { tv: detail },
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
      { error: "Failed to fetch TV series details." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
