"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Loader2, Moon, Sun } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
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
        body: JSON.stringify({ mode: "login", email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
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

  function fillDemo() {
    setEmail("member@ona.world");
    setPassword("ona-demo-2026");
    setError("");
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
            <span>Back to ONA</span>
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

        <main className="w-full max-w-sm mx-auto my-12 space-y-7">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-[#121212] flex items-center justify-center text-xs font-bold">
                O
              </div>
              <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-white">
                ONA.
              </span>
            </div>
            <h1 className="text-3xl font-normal tracking-[-0.02em] text-zinc-900 dark:text-white/95 pt-2">
              Sign in to your workspace
            </h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-white/55 leading-relaxed">
              Access your personal events, studios, social channels, and marketplace offers.
            </p>
          </div>

          {error && (
            <div className="text-xs text-zinc-900 dark:text-white bg-zinc-100 dark:bg-white/10 border border-zinc-300 dark:border-white/20 px-3.5 py-2.5">
              {error}
            </div>
          )}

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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                autoComplete="email"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] text-zinc-900 dark:text-white focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-zinc-700 dark:text-white/75"
              >
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] text-zinc-900 dark:text-white focus:outline-none focus:border-zinc-900 dark:focus:border-white"
              />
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

          <div className="pt-4 border-t border-zinc-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              type="button"
              onClick={fillDemo}
              className="text-zinc-500 dark:text-white/50 hover:text-zinc-900 dark:hover:text-white underline cursor-pointer"
            >
              Use demo account
            </button>
            <Link
              href="/signup"
              className="font-medium text-zinc-900 dark:text-white hover:underline"
            >
              Create new account →
            </Link>
          </div>
        </main>

        <footer className="flex items-center justify-between text-[11px] text-zinc-400 dark:text-white/40">
          <span>ONA Platform</span>
          <Link href="/status" className="hover:underline">
            System Status
          </Link>
        </footer>
      </div>

      {/* Right Column: Editorial Nano Banana Art Panel */}
      <aside className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-l border-zinc-200 dark:border-[#313131] bg-[#F4F4F5] dark:bg-[#191919]">
        <img
          src="/images/hero-landscape-light.jpg"
          alt="ONA architectural landscape"
          className="dark:hidden absolute inset-0 w-full h-full object-cover object-center"
        />
        <img
          src="/images/ona-showcase.jpg"
          alt="ONA monochrome workspace architecture"
          className="hidden dark:block absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/10 to-transparent dark:from-[#121212]/90 dark:via-[#121212]/20 dark:to-transparent"
        />
        <div className="relative mt-auto p-10 max-w-lg space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-600 dark:text-white/55">
            Multi-User Architecture
          </p>
          <p className="text-xl font-normal leading-snug text-zinc-900 dark:text-white/95">
            Independent accounts, live event monitoring, four-format studios, and commerce in one calm workspace.
          </p>
        </div>
      </aside>
    </div>
  );
}
