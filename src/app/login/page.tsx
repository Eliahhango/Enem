"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("ona_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("ona_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ mode: "login", email, password }),
      });
      const raw = await res.text();
      let data: { error?: string } = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        setError(data.error || `Sign in failed (HTTP ${res.status}).`);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const next = params.get("next");
      router.push(next && next.startsWith("/") ? next : "/dashboard");
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleOAuth() {
    setError("");
    setOauthBusy(true);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "oauth", provider: "google" }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setError(data.error || "Google sign-in is not configured.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Unable to reach Google sign-in.");
    } finally {
      setOauthBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#121212] text-zinc-900 dark:text-white/90 transition-colors">
      {/* Left Column: Clean Editorial Form */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 py-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to ENEM</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-lg text-zinc-500 dark:text-white/60 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>

        <main className="w-full max-w-sm mx-auto my-12 space-y-6">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-[#121212] flex items-center justify-center text-xs font-bold">
                E
              </div>
              <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-white">
                ENEM
              </span>
            </div>
            <h1 className="text-3xl font-normal tracking-[-0.02em] text-zinc-900 dark:text-white/95 pt-2">
              Sign in to your workspace
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-white/55 leading-relaxed">
              Manage 1-link offers, protected milestones, Proof-of-Work cards, and retainers.
            </p>
          </div>

          {error && (
            <div className="text-xs text-zinc-900 dark:text-white bg-zinc-100 dark:bg-white/10 border border-zinc-300 dark:border-white/20 px-3.5 py-2.5">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={oauthBusy}
            onClick={handleGoogleOAuth}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] hover:bg-zinc-100 dark:hover:bg-[#222226] py-2.5 text-xs font-medium text-zinc-900 dark:text-white transition-colors cursor-pointer"
          >
            <span>{oauthBusy ? "Connecting to Google…" : "Continue with Google"}</span>
          </button>

          <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400 dark:text-white/35">
            <span className="h-px flex-1 bg-zinc-200 dark:bg-white/[0.08]" />
            <span>OR</span>
            <span className="h-px flex-1 bg-zinc-200 dark:bg-white/[0.08]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-zinc-700 dark:text-white/75"
              >
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                autoComplete="email"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] text-zinc-900 dark:text-white focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-zinc-700 dark:text-white/75"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] text-zinc-500 dark:text-white/50 hover:text-zinc-900 dark:hover:text-white hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] text-zinc-900 dark:text-white focus:outline-none focus:border-zinc-900 dark:focus:border-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-between rounded-lg bg-zinc-900 dark:bg-white/90 text-white dark:text-[#121212] pl-4 pr-2 py-2.5 text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              <span>{loading ? "Signing in…" : "Sign in"}</span>
              <span className="w-7 h-7 rounded-md bg-white/15 dark:bg-[#121212] text-white flex items-center justify-center">
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </span>
            </button>
          </form>

          <div className="pt-4 border-t border-zinc-200 dark:border-white/[0.08] flex items-center justify-between text-xs">
            <span className="text-zinc-500 dark:text-white/50">
              New to ENEM?
            </span>
            <Link
              href="/signup"
              className="font-medium text-zinc-900 dark:text-white hover:underline"
            >
              Create new account →
            </Link>
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-zinc-400 dark:text-white/40">
          <span>ENEM Platform</span>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:underline">
              Terms
            </Link>
            <Link href="/privacy" className="hover:underline">
              Privacy
            </Link>
            <Link href="/status" className="hover:underline">
              System Status
            </Link>
          </div>
        </footer>
      </div>

      {/* Right Column: Editorial Artwork Panel */}
      <aside className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-l border-zinc-200 dark:border-[#313131] bg-[#F4F4F5] dark:bg-[#191919]">
        <img
          src="/images/hero-landscape-light.jpg"
          alt="ENEM architectural landscape"
          className="dark:hidden absolute inset-0 w-full h-full object-cover object-center"
        />
        <img
          src="/images/ona-showcase.jpg"
          alt="ENEM monochrome workspace architecture"
          className="hidden dark:block absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/10 to-transparent dark:from-[#121212]/90 dark:via-[#121212]/20 dark:to-transparent"
        />
        <div className="relative mt-auto p-10 max-w-lg space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-600 dark:text-white/55">
            Milestone Protection &amp; Proof-of-Work
          </p>
          <p className="text-xl font-normal leading-snug text-zinc-900 dark:text-white/95">
            Every approved milestone mints a cryptographically verified Proof-of-Work certificate.
          </p>
        </div>
      </aside>
    </div>
  );
}
