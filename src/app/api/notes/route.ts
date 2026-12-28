import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeOnaDb } from "@/lib/store";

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
  const body = await req.json();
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
  writeOnaDb(db);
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
  writeOnaDb(db);
  return NextResponse.json({
    notes: db.researchNotes.filter(
      (n) => !n.userId || n.userId === user.id
    ),
  });
}
