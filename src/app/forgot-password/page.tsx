"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Loader2, Moon, Sun } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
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
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "forgotPassword", email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send reset link.");
        return;
      }
      setMessage(
        data.message ||
          "If an account exists for that email, a password reset link has been sent."
      );
    } catch {
      setError("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#121212] text-zinc-900 dark:text-white/90 flex flex-col justify-between px-6 py-8">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-900/5 dark:hover:bg-white/10 cursor-pointer"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <main className="w-full max-w-sm mx-auto my-12 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-normal tracking-tight">
            Reset your password
          </h1>
          <p className="text-xs text-zinc-500 dark:text-white/55">
            Enter your account email and we&apos;ll send a recovery link.
          </p>
        </div>

        {error && (
          <div className="text-xs bg-zinc-100 dark:bg-white/10 border border-zinc-300 dark:border-white/20 px-3.5 py-2.5">
            {error}
          </div>
        )}
        {message && (
          <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="reset-email"
              className="block text-xs font-medium text-zinc-700 dark:text-white/75"
            >
              Email address
            </label>
            <input
              id="reset-email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] focus:outline-none focus:border-zinc-900 dark:focus:border-white"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-between rounded-lg bg-zinc-900 dark:bg-white/90 text-white dark:text-[#121212] pl-4 pr-2 py-2.5 text-sm font-medium cursor-pointer"
          >
            <span>{loading ? "Sending…" : "Send reset link"}</span>
            <span className="w-7 h-7 rounded-md bg-white/15 dark:bg-[#121212] text-white flex items-center justify-center">
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
          </button>
        </form>
      </main>

      <footer className="max-w-5xl w-full mx-auto flex items-center justify-between text-[11px] text-zinc-400">
        <span>ENEM Platform</span>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
        </div>
      </footer>
    </div>
  );
}
