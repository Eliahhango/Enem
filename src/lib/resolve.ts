export interface ResolveStreamOptions {
  type?: "movie" | "tv";
  tmdbId: number | string;
  season?: number;
  episode?: number;
}

export interface ResolveStreamResult {
  sources: string[];
  verified: boolean;
}

export async function resolveStream({
  type = "movie",
  tmdbId,
  season = 1,
  episode = 1,
}: ResolveStreamOptions): Promise<ResolveStreamResult> {
  const params = new URLSearchParams({
    type,
    tmdb: String(tmdbId),
  });
  if (type === "tv") {
    params.set("s", String(season));
    params.set("e", String(episode));
  }

  const res = await fetch(`/api/resolve-stream?${params.toString()}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Stream resolver returned ${res.status}.`);
  }

  const sources = Array.isArray(body.sources)
    ? body.sources.filter((value: unknown): value is string => typeof value === "string" && value.length > 0)
    : [];

  return {
    sources,
    verified: Boolean(body.verified),
  };
}
