"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
} from "lucide-react";

interface HealthService {
  id: string;
  name: string;
  status: string;
  detail: string;
}

interface HealthPayload {
  status: string;
  timestamp: string;
  latencyMs: number;
  architecture: {
    authProvider: string;
    signingKeyId: string;
    ledgerInvariant: string;
    protectionFeeCap: string;
    loyaltyRate: string;
  };
  services: HealthService[];
}

export default function StatusPage() {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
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

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) throw new Error("Health endpoint returned an error.");
      const data = await res.json();
      setHealth(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load system status."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#121212] text-zinc-900 dark:text-white/90 px-6 py-8 transition-colors">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to ENEM</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchHealth}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] text-xs font-medium hover:bg-zinc-100 dark:hover:bg-[#242424] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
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
        </header>

        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-500 dark:text-white/50">
              ENEM Reliability Monitor
            </p>
            <h1 className="text-3xl font-normal tracking-tight text-zinc-900 dark:text-white/95">
              System Status
            </h1>
          </div>

          {error ? (
            <div className="border border-zinc-300 dark:border-white/20 bg-zinc-100 dark:bg-white/10 px-5 py-4 text-xs text-zinc-900 dark:text-white">
              {error}
            </div>
          ) : loading && !health ? (
            <div className="border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] px-5 py-6 flex items-center gap-3 text-xs text-zinc-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Probing platform services…</span>
            </div>
          ) : health ? (
            <div className="border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-zinc-900 dark:text-white" />
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-white">
                    All Systems Operational
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-white/55">
                    Last checked {new Date(health.timestamp).toLocaleTimeString()} · API latency {health.latencyMs}ms
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono uppercase px-2.5 py-1 border border-zinc-200 dark:border-[#313131] bg-white dark:bg-[#121212] text-zinc-900 dark:text-white">
                {health.status}
              </span>
            </div>
          ) : null}
        </div>

        {/* Operational Architecture Indicators */}
        {health && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Auth Mode", value: health.architecture.authProvider },
              { label: "PoW Key", value: health.architecture.signingKeyId },
              { label: "Ledger", value: health.architecture.ledgerInvariant },
              { label: "Fee Cap", value: health.architecture.protectionFeeCap },
              { label: "Loyalty", value: health.architecture.loyaltyRate },
            ].map((m) => (
              <div
                key={m.label}
                className="border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] p-4"
              >
                <p className="text-[11px] text-zinc-500 dark:text-white/50">
                  {m.label}
                </p>
                <p className="text-xs sm:text-sm font-mono font-medium text-zinc-900 dark:text-white mt-1 truncate">
                  {m.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Services List */}
        {health && (
          <div className="border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] divide-y divide-zinc-200 dark:divide-white/[0.06]">
            {health.services.map((svc) => (
              <div
                key={svc.id}
                className="px-5 py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-white shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-white/90 truncate">
                      {svc.name}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-white/55 truncate">
                      {svc.detail}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-zinc-600 dark:text-white/70 shrink-0">
                  Operational
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-white/50 pt-2">
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:underline">Terms</Link>
            <Link href="/privacy" className="hover:underline">Privacy</Link>
          </div>
          <Link href="/login" className="hover:underline">
            Account Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
