import { NextRequest, NextResponse } from "next/server";
import {
  isTmdbConfigured,
  normalizeTvEpisode,
  normalizeTvSeason,
  RawTmdbSeason,
  TmdbError,
  tmdbFetch,
  TvSeasonDetail,
} from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string; season: string }> }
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

  const { id, season } = await context.params;
  if (!/^\d{1,12}$/.test(id)) {
    return NextResponse.json(
      { error: "Invalid TV series ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (!/^\d{1,4}$/.test(season)) {
    return NextResponse.json(
      { error: "Invalid season number." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const seasonNumber = Math.min(Math.max(Number(season) || 1, 0), 1000);

  try {
    const raw = await tmdbFetch<RawTmdbSeason>(
      `/tv/${id}/season/${seasonNumber}`,
      { language: "en-US" }
    );
    const summary = normalizeTvSeason(raw);
    const episodes = Array.isArray(raw.episodes)
      ? raw.episodes.map((episode) => normalizeTvEpisode(episode, seasonNumber))
      : [];
    const detail: TvSeasonDetail = {
      ...summary,
      id: typeof raw.id === "number" ? raw.id : summary.id,
      seasonNumber,
      name: raw.name || `Season ${seasonNumber}`,
      episodeCount: episodes.length || summary.episodeCount,
      episodes,
    };

    return NextResponse.json(
      { season: detail },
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
      { error: "Failed to fetch season details." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
