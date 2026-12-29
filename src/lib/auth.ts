import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { readOnaDb, writeOnaDb } from "./store";
import { OnaAccount, OnaDatabase, OnaUser } from "./types";

export const SESSION_COOKIE_NAME = "ona_session";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function toPublicUser(account: OnaAccount | null): OnaUser {
  if (!account) {
    return {
      id: "",
      displayName: "Guest",
      email: "",
      signedIn: false,
    };
  }
  return {
    id: account.id,
    displayName: account.displayName,
    email: account.email,
    signedIn: true,
    role: account.role,
    handle:
      account.handle ||
      account.email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_"),
    trustTier: account.trustTier || "tier_0_new",
    kycStatus: account.kycStatus || "unverified",
  };
}

export async function getSessionContext(req?: NextRequest): Promise<{
  db: OnaDatabase;
  account: OnaAccount | null;
  user: OnaUser;
  token: string | null;
}> {
  const db = readOnaDb();
  let token: string | null = null;

  if (req) {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  }

  if (!token) {
    return { db, account: null, user: toPublicUser(null), token: null };
  }

  const userId = db.sessions[token];
  if (!userId) {
    return { db, account: null, user: toPublicUser(null), token };
  }

  const account = db.accounts.find((a) => a.id === userId) ?? null;
  if (!account) {
    return { db, account: null, user: toPublicUser(null), token };
  }

  return { db, account, user: toPublicUser(account), token };
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function destroySession(db: OnaDatabase, token: string | null): void {
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    writeOnaDb(db);
  }
}
