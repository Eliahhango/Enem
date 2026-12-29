import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { readOnaDb, writeOnaDb } from "./store";
import { createSupabaseServerClient, isSupabaseConfigured } from "./supabase/server";
import { OnaAccount, OnaDatabase, OnaUser } from "./types";

export const SESSION_COOKIE_NAME = "ona_session";

function getSessionSecret(): string {
  return (
    process.env.ENEM_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "enem_stateless_session_secret_v1"
  );
}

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

/**
 * Creates a stateless HMAC-SHA256 signed session token so authentication persists
 * across serverless lambda instances even without shared /tmp disk.
 */
export function createSignedSessionToken(account: OnaAccount): string {
  const payload = {
    id: account.id,
    displayName: account.displayName,
    email: account.email,
    role: account.role,
    handle: account.handle,
    trustTier: account.trustTier || "tier_0_new",
    kycStatus: account.kycStatus || "unverified",
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedSessionToken(token: string): OnaUser | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expected = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encoded)
      .digest("base64url");
    if (
      sig.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    ) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    );
    if (!parsed.id || !parsed.email || (parsed.exp && Date.now() > parsed.exp)) {
      return null;
    }
    return {
      id: parsed.id,
      displayName: parsed.displayName || parsed.email.split("@")[0],
      email: parsed.email,
      signedIn: true,
      role: parsed.role || "Creator",
      handle:
        parsed.handle ||
        parsed.email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_"),
      trustTier: parsed.trustTier || "tier_0_new",
      kycStatus: parsed.kycStatus || "unverified",
    };
  } catch {
    return null;
  }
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

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient(req);
      const {
        data: { user: sbUser },
      } = await supabase.auth.getUser();

      if (sbUser && sbUser.email) {
        const email = sbUser.email;
        const meta = sbUser.user_metadata || {};
        const displayName =
          (typeof meta.display_name === "string" && meta.display_name.trim()) ||
          (typeof meta.full_name === "string" && meta.full_name.trim()) ||
          email.split("@")[0];
        const handle =
          (typeof meta.handle === "string" && meta.handle.trim()) ||
          email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();
        const role =
          (typeof meta.role === "string" && meta.role.trim()) || "Creator";

        const user: OnaUser = {
          id: sbUser.id,
          displayName,
          email,
          signedIn: true,
          role,
          handle,
          trustTier: "tier_0_new",
          kycStatus: "unverified",
        };
        return { db, account: null, user, token: null };
      }
      return { db, account: null, user: toPublicUser(null), token: null };
    } catch {
      return { db, account: null, user: toPublicUser(null), token: null };
    }
  }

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

  // 1. Try stateless HMAC-signed session token first (works across serverless instances)
  const signedUser = verifySignedSessionToken(token);
  if (signedUser) {
    const existingAccount =
      db.accounts.find((a) => a.id === signedUser.id) ?? null;
    return { db, account: existingAccount, user: signedUser, token };
  }

  // 2. Fallback to legacy opaque session map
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
