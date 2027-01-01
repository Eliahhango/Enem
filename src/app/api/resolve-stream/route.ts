import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;
const PROBE_TIMEOUT_MS = 3_000;

type RateBucket = { count: number; resetAt: number };
const globalForResolver = globalThis as unknown as {
  __enemResolverBuckets?: Map<string, RateBucket>;
};
const buckets =
  globalForResolver.__enemResolverBuckets ||
  (globalForResolver.__enemResolverBuckets = new Map<string, RateBucket>());

function getClientKey(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip") || "local";
}

function isAllowed(req: NextRequest): boolean {
  const now = Date.now();
  if (buckets.size > 2_000) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }
  const key = getClientKey(req);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_LIMIT) return false;
  bucket.count += 1;
  return true;
}

function buildCandidates(
  type: "movie" | "tv",
  tmdb: string,
  season: number,
  episode: number
): string[] {
  if (type === "tv") {
    return [
      `https://vidsrc.to/embed/tv/${tmdb}/${season}/${episode}`,
      `https://vidsrc.me/embed/tv?tmdb=${tmdb}&season=${season}&episode=${episode}`,
      `https://multiembed.mov/?video_id=${tmdb}&tmdb=1&s=${season}&e=${episode}`,
      `https://www.2embed.cc/embedtv/${tmdb}&s=${season}&e=${episode}`,
      `https://vidcore.net/tv/${tmdb}/${season}/${episode}?autoplay=false`,
      `https://vidlink.pro/tv/${tmdb}/${season}/${episode}?autoplay=false`,
    ];
  }
  return [
    `https://vidsrc.to/embed/movie/${tmdb}`,
    `https://vidsrc.me/embed/movie?tmdb=${tmdb}`,
    `https://multiembed.mov/?video_id=${tmdb}&tmdb=1`,
    `https://www.2embed.cc/embed/${tmdb}`,
    `https://vidcore.net/movie/${tmdb}?autoplay=false`,
    `https://vidlink.pro/movie/${tmdb}?autoplay=false`,
  ];
}

async function probeUrl(targetUrl: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const response = await fetch(targetUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  if (!isAllowed(req)) {
    return NextResponse.json(
      { error: "Too many stream resolution requests." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") === "tv" ? "tv" : "movie";
  const tmdb = (sp.get("tmdb") || "").trim();
  if (!/^\d{1,12}$/.test(tmdb)) {
    return NextResponse.json(
      { error: "Invalid TMDB ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawSeason = (sp.get("s") || "1").trim();
  const rawEpisode = (sp.get("e") || "1").trim();
  const season = /^\d{1,4}$/.test(rawSeason)
    ? Math.min(Math.max(Number(rawSeason) || 1, 1), 1000)
    : 1;
  const episode = /^\d{1,4}$/.test(rawEpisode)
    ? Math.min(Math.max(Number(rawEpisode) || 1, 1), 1000)
    : 1;

  const candidates = buildCandidates(type, tmdb, season, episode);
  const checks = await Promise.all(candidates.map(probeUrl));
  const liveUrls = candidates.filter((_url, idx) => checks[idx]);

  return NextResponse.json(
    {
      sources: liveUrls.length > 0 ? liveUrls : candidates.slice(0, 3),
      verified: liveUrls.length > 0,
      type,
      tmdbId: tmdb,
      ...(type === "tv" ? { season, episode } : {}),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
