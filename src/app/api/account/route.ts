import { NextRequest, NextResponse } from "next/server";
import { readOnaDb, writeOnaDb } from "@/lib/store";

export async function GET() {
  const db = readOnaDb();
  return NextResponse.json({ user: db.user });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = readOnaDb();
  const { mode, email, displayName } = body;

  if (mode === "logout") {
    db.user.signedIn = false;
    writeOnaDb(db);
    return NextResponse.json({
      user: db.user,
      message: "You have signed out.",
    });
  }

  if (mode === "login") {
    if (!email?.trim()) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }
    db.user.email = email.trim();
    db.user.signedIn = true;
    writeOnaDb(db);
    return NextResponse.json({
      user: db.user,
      message: "Welcome back. You are signed in.",
    });
  }

  if (mode === "signup") {
    if (!email?.trim()) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }
    db.user.email = email.trim();
    db.user.displayName =
      displayName?.trim() || email.trim().split("@")[0] || "ONA Member";
    db.user.signedIn = true;
    writeOnaDb(db);
    return NextResponse.json({
      user: db.user,
      message: "Your account has been created.",
    });
  }

  return NextResponse.json({ error: "Invalid account action." }, { status: 400 });
}
