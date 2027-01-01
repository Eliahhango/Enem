import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeEnemDb } from "@/lib/store";

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ notes: [] });
  }
  return NextResponse.json({
    notes: db.researchNotes.filter(
      (n) => !n.userId || n.userId === user.id
    ),
  });
}

export async function POST(req: NextRequest) {
  let body: { text?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  if (!body.text || typeof body.text !== "string" || !body.text.trim()) {
    return NextResponse.json({ error: "Note text is required." }, { status: 400 });
  }
  const note = {
    id: `note_${Date.now()}`,
    userId: user.id,
    text: body.text.trim(),
    createdAt: new Date().toISOString(),
  };
  db.researchNotes.unshift(note);
  writeEnemDb(db);
  return NextResponse.json({
    note,
    notes: db.researchNotes.filter(
      (n) => !n.userId || n.userId === user.id
    ),
  });
}

export async function DELETE(req: NextRequest) {
  const noteId = req.nextUrl.searchParams.get("noteId");
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  db.researchNotes = db.researchNotes.filter(
    (n) => !(n.id === noteId && (!n.userId || n.userId === user.id))
  );
  writeEnemDb(db);
  return NextResponse.json({
    notes: db.researchNotes.filter(
      (n) => !n.userId || n.userId === user.id
    ),
  });
}
