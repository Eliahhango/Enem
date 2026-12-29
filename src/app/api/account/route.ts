import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  clearSessionCookie,
  createSessionToken,
  destroySession,
  getSessionContext,
  hashPassword,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";
import { writeOnaDb } from "@/lib/store";
import { OnaAccount } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const { db, user } = await getSessionContext(req);
    return NextResponse.json({
      user,
      accountsCount: db.accounts.length,
    });
  } catch {
    return NextResponse.json({ user: toPublicUser(null), accountsCount: 0 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { db, token } = await getSessionContext(req);
    const { mode, email, password, displayName, role } = body;

  if (mode === "logout") {
    destroySession(db, token);
    const res = NextResponse.json({
      user: toPublicUser(null),
      message: "You have signed out.",
    });
    clearSessionCookie(res);
    return res;
  }

  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (mode === "login") {
    if (!normalizedEmail) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }
    if (!password || typeof password !== "string") {
      return NextResponse.json({ error: "Password is required." }, { status: 400 });
    }

    const account = db.accounts.find(
      (a) => a.email.toLowerCase() === normalizedEmail
    );
    if (!account || !verifyPassword(password, account.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const newToken = createSessionToken();
    db.sessions[newToken] = account.id;
    writeOnaDb(db);

    const res = NextResponse.json({
      user: toPublicUser(account),
      message: "Welcome back. You are signed in.",
    });
    attachSessionCookie(res, newToken);
    return res;
  }

  if (mode === "signup") {
    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }
    if (!password || typeof password !== "string" || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const exists = db.accounts.some(
      (a) => a.email.toLowerCase() === normalizedEmail
    );
    if (exists) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const baseHandle = (
      (typeof displayName === "string" && displayName.trim()) ||
      normalizedEmail.split("@")[0] ||
      "creator"
    )
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "_")
      .replace(/_+/g, "_")
      .slice(0, 28);
    const handleExists = db.accounts.some(
      (a) => (a.handle || "").toLowerCase() === baseHandle
    );

    const newAccount: OnaAccount = {
      id: `usr_${Date.now()}`,
      displayName:
        (typeof displayName === "string" && displayName.trim()) ||
        normalizedEmail.split("@")[0] ||
        "ENEM Member",
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: (typeof role === "string" && role.trim()) || "Creator",
      handle: handleExists
        ? `${baseHandle}_${String(Date.now()).slice(-4)}`
        : baseHandle || `user_${String(Date.now()).slice(-4)}`,
      trustTier: "tier_0_new",
      kycStatus: "unverified",
      createdAt: new Date().toISOString(),
    };

    db.accounts.push(newAccount);
    const newToken = createSessionToken();
    db.sessions[newToken] = newAccount.id;
    writeOnaDb(db);

    const res = NextResponse.json({
      user: toPublicUser(newAccount),
      message: "Your account has been created.",
    });
    attachSessionCookie(res, newToken);
    return res;
  }

    return NextResponse.json({ error: "Invalid account action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Account service error. Please try again.",
      },
      { status: 500 }
    );
  }
}
