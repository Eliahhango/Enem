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
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { OnaAccount } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const { db, user } = await getSessionContext(req);
    return NextResponse.json({
      user,
      accountsCount: db.accounts.length,
      authProvider: isSupabaseConfigured() ? "supabase" : "local",
    });
  } catch {
    return NextResponse.json({ user: toPublicUser(null), accountsCount: 0 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mode, email, password, displayName, role } = body;

    // 1. Supabase Auth path when Supabase env vars are configured
    if (isSupabaseConfigured()) {
      const pendingRes = NextResponse.json({ ok: true });
      const supabase = await createSupabaseServerClient(req, pendingRes);

      if (mode === "logout") {
        await supabase.auth.signOut();
        const res = NextResponse.json({
          user: toPublicUser(null),
          message: "You have signed out.",
        });
        pendingRes.cookies.getAll().forEach((c) => res.cookies.set(c));
        return res;
      }

      const normalizedEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";

      if (mode === "login") {
        if (!normalizedEmail || !password) {
          return NextResponse.json(
            { error: "Email and password are required." },
            { status: 400 }
          );
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (error || !data.user) {
          return NextResponse.json(
            { error: error?.message || "Invalid email or password." },
            { status: 401 }
          );
        }

        const meta = data.user.user_metadata || {};
        const res = NextResponse.json({
          user: {
            id: data.user.id,
            displayName:
              meta.display_name || meta.full_name || normalizedEmail.split("@")[0],
            email: data.user.email || normalizedEmail,
            signedIn: true,
            role: meta.role || "Creator",
            handle:
              meta.handle ||
              normalizedEmail.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_"),
          },
          message: "Welcome back. You are signed in.",
        });
        pendingRes.cookies.getAll().forEach((c) => res.cookies.set(c));
        return res;
      }

      if (mode === "forgotPassword") {
        if (!normalizedEmail || !normalizedEmail.includes("@")) {
          return NextResponse.json(
            { error: "Please enter a valid email address." },
            { status: 400 }
          );
        }
        await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${req.nextUrl.origin}/login`,
        });
        return NextResponse.json({
          message:
            "If an account exists for that email, a password reset link has been sent.",
        });
      }

      if (mode === "oauth") {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${req.nextUrl.origin}/api/auth/callback`,
          },
        });
        if (error || !data.url) {
          return NextResponse.json(
            { error: error?.message || "Unable to start Google sign-in." },
            { status: 400 }
          );
        }
        return NextResponse.json({ url: data.url });
      }

      if (mode === "signup") {
        if (!normalizedEmail || !normalizedEmail.includes("@")) {
          return NextResponse.json(
            { error: "A valid email address is required." },
            { status: 400 }
          );
        }
        if (!password || typeof password !== "string" || password.length < 8) {
          return NextResponse.json(
            { error: "Password must be at least 8 characters." },
            { status: 400 }
          );
        }

        const cleanName =
          (typeof displayName === "string" && displayName.trim()) ||
          normalizedEmail.split("@")[0] ||
          "ENEM Member";
        const handle = cleanName
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "_")
          .replace(/_+/g, "_")
          .slice(0, 28);

        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              display_name: cleanName,
              full_name: cleanName,
              role: (typeof role === "string" && role.trim()) || "Creator",
              handle,
            },
          },
        });

        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }

        // If email confirmation is enabled in Supabase, session will be null
        if (!data.session) {
          const res = NextResponse.json({
            user: toPublicUser(null),
            requiresEmailConfirmation: true,
            message:
              "Account created! Please check your email to confirm your address before signing in.",
          });
          pendingRes.cookies.getAll().forEach((c) => res.cookies.set(c));
          return res;
        }

        const res = NextResponse.json({
          user: {
            id: data.user?.id || "",
            displayName: cleanName,
            email: normalizedEmail,
            signedIn: true,
            role: (typeof role === "string" && role.trim()) || "Creator",
            handle,
          },
          message: "Your account has been created.",
        });
        pendingRes.cookies.getAll().forEach((c) => res.cookies.set(c));
        return res;
      }

      return NextResponse.json(
        { error: "Invalid account action." },
        { status: 400 }
      );
    }

    // 2. Local development fallback when Supabase env vars are not set
    const { db, token } = await getSessionContext(req);

    if (mode === "logout") {
      destroySession(db, token);
      const res = NextResponse.json({
        user: toPublicUser(null),
        message: "You have signed out.",
      });
      clearSessionCookie(res);
      return res;
    }

    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (mode === "login") {
      if (!normalizedEmail) {
        return NextResponse.json({ error: "Email is required." }, { status: 400 });
      }
      if (!password || typeof password !== "string") {
        return NextResponse.json(
          { error: "Password is required." },
          { status: 400 }
        );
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

    if (mode === "forgotPassword") {
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        return NextResponse.json(
          { error: "Please enter a valid email address." },
          { status: 400 }
        );
      }
      return NextResponse.json({
        message:
          "If an account exists for that email, a password reset link has been sent.",
      });
    }

    if (mode === "oauth") {
      return NextResponse.json(
        {
          error:
            "Google OAuth requires Supabase environment variables in this environment.",
        },
        { status: 400 }
      );
    }

    if (mode === "signup") {
      if (!normalizedEmail || !normalizedEmail.includes("@")) {
        return NextResponse.json(
          { error: "A valid email address is required." },
          { status: 400 }
        );
      }
      if (!password || typeof password !== "string" || password.length < 8) {
        return NextResponse.json(
          { error: "Password must be at least 8 characters." },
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

    return NextResponse.json(
      { error: "Invalid account action." },
      { status: 400 }
    );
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
