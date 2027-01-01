import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeEnemDb } from "@/lib/store";

export const dynamic = "force-dynamic";

const MOVIE_ID_RE = /^\d{1,12}$/;

function isSafeStreamUrl(raw: string): boolean {
  if (raw.startsWith("/api/upload/")) {
    return !raw.includes("..");
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  return NextResponse.json(
    {
      streams: db.movieStreams || {},
      signedIn: user.signedIn,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json(
      { error: "Please sign in to attach a movie stream." },
      { status: 401 }
    );
  }

  const movieId = String(body.movieId || "").trim();
  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 140)
      : `Movie ${movieId}`;
  const streamUrl =
    typeof body.streamUrl === "string" ? body.streamUrl.trim().slice(0, 1024) : "";
  const quality =
    typeof body.quality === "string" && body.quality.trim()
      ? body.quality.trim().slice(0, 32)
      : "HD";

  if (!MOVIE_ID_RE.test(movieId)) {
    return NextResponse.json({ error: "Invalid movie ID." }, { status: 400 });
  }
  if (!streamUrl || !isSafeStreamUrl(streamUrl)) {
    return NextResponse.json(
      {
        error:
          "Enter a valid HTTPS video URL (.mp4, .webm, .m3u8) or upload a video file.",
      },
      { status: 400 }
    );
  }

  if (!db.movieStreams) db.movieStreams = {};
  db.movieStreams[movieId] = {
    movieId,
    title,
    streamUrl,
    quality,
    updatedBy: user.displayName,
    updatedAt: new Date().toISOString(),
  };
  writeEnemDb(db);

  return NextResponse.json({
    stream: db.movieStreams[movieId],
    streams: db.movieStreams,
  });
}

export async function DELETE(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401 }
    );
  }

  const movieId = (req.nextUrl.searchParams.get("movieId") || "").trim();
  if (!MOVIE_ID_RE.test(movieId)) {
    return NextResponse.json({ error: "Invalid movie ID." }, { status: 400 });
  }

  if (db.movieStreams && db.movieStreams[movieId]) {
    delete db.movieStreams[movieId];
    writeEnemDb(db);
  }

  return NextResponse.json({ streams: db.movieStreams || {} });
}
