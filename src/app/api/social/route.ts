import { NextRequest, NextResponse } from "next/server";
import { readOnaDb, writeOnaDb } from "@/lib/store";

export async function GET() {
  const db = readOnaDb();
  return NextResponse.json({ posts: db.posts, signedIn: db.user.signedIn });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = readOnaDb();
  if (!db.user.signedIn) {
    return NextResponse.json(
      { error: "Please sign in from Account before publishing." },
      { status: 401 }
    );
  }
  if (!body.content || typeof body.content !== "string" || !body.content.trim()) {
    return NextResponse.json({ error: "Post content is required." }, { status: 400 });
  }
  const newPost = {
    id: `post_${Date.now()}`,
    author: db.user.displayName || "ONA member",
    content: body.content.trim().slice(0, 5000),
    createdAt: new Date().toISOString(),
  };
  db.posts.unshift(newPost);
  writeOnaDb(db);
  return NextResponse.json({ post: newPost, posts: db.posts });
}
