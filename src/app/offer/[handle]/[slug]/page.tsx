"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { EnemOffering, EnemPoWCard } from "@/lib/types";
import { computeProtectionFee, formatMoneyMinor } from "@/lib/ledger";

export default function PublicOfferPage() {
  const params = useParams<{ handle: string; slug: string }>();
  const router = useRouter();
  const [offering, setOffering] = useState<EnemOffering | null>(null);
  const [recentPoW, setRecentPoW] = useState<EnemPoWCard[]>([]);
  const [verifiedCount, setVerifiedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [clientEmail, setClientEmail] = useState("");
  const [clientCompany, setClientCompany] = useState("");
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("ona_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");

    fetch(
      `/api/offerings?handle=${encodeURIComponent(
        params.handle
      )}&slug=${encodeURIComponent(params.slug)}`
    )
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) {
          setError(d.error || "Offering not found.");
        } else {
          setOffering(d.offering);
          setRecentPoW(d.recentPoW || []);
          setVerifiedCount(d.creatorStats?.verifiedCount || 0);
        }
      })
      .catch(() => setError("Failed to load offering."))
      .finally(() => setLoading(false));
  }, [params.handle, params.slug]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("ona_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  async function startCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!offering) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "startFromOffering",
          offeringId: offering.id,
          clientEmail,
          clientCompany,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to initiate milestone checkout.");
        return;
      }
      router.push(`/c/${data.contract.checkoutToken}`);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#111215] flex items-center justify-center text-xs text-zinc-500">
        Loading 1-link offer…
      </div>
    );
  }

  if (!offering) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#111215] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-sm font-medium text-zinc-900 dark:text-white">
          {error || "Offer not found."}
        </p>
        <Link href="/" className="text-xs underline text-zinc-500">
          Back to ENEM
        </Link>
      </div>
    );
  }

  const fee = computeProtectionFee(
    offering.priceMinor,
    offering.currency,
    offering.feeBearer
  );
  const dueToday = offering.priceMinor + fee.clientFeeMinor;

  return (
    <div className="min-h-screen bg-white dark:bg-[#111215] text-zinc-900 dark:text-[#EDEDEF]">
      {/* Top Bar */}
      <header className="border-b border-zinc-200 dark:border-white/[0.08] px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-semibold text-sm text-zinc-900 dark:text-white">
              ENEM
            </Link>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              @{offering.creatorHandle} · {verifiedCount} Verified PoW
            </span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (60%): Scope & Verified PoW */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
              {offering.title}
            </h1>
            <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
              Turnaround: {offering.turnaroundDays} Business Days · Revisions: {offering.revisionLimit} Rounds Included
            </p>
            {offering.summary && (
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed pt-1">
                {offering.summary}
              </p>
            )}
          </div>

          {offering.scopeChecklist.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#17181C] p-6 space-y-3">
              <h2 className="text-xs font-mono uppercase tracking-[0.12em] text-zinc-500">
                What You Get (Scope Checklist)
              </h2>
              <ul className="space-y-2.5">
                {offering.scopeChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {recentPoW.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-mono uppercase tracking-[0.12em] text-zinc-500">
                Recent Verified Proof-of-Work
              </h2>
              <div className="space-y-2">
                {recentPoW.map((p) => (
                  <Link
                    key={p.id}
                    href={`/verify/${p.powCode}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-white/[0.08] px-4 py-3 text-xs hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                  >
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      {p.powCode} · {p.onTimeDelivered ? "On-Time" : "Verified"} · {p.amountBand}
                    </span>
                    <span className="text-zinc-500 truncate">{p.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (40%): Sticky Milestone Checkout */}
        <aside className="lg:col-span-5 lg:sticky lg:top-8 rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#17181C] p-6 space-y-5">
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-zinc-500">Milestone 1 Scope</span>
              <span className="font-mono font-medium">
                {formatMoneyMinor(offering.priceMinor, offering.currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">
                Protection Fee ({offering.feeBearer})
              </span>
              <span className="font-mono">
                {formatMoneyMinor(fee.clientFeeMinor, offering.currency)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-zinc-200 dark:border-white/[0.08] flex justify-between text-sm font-semibold">
              <span>Due Today</span>
              <span className="font-mono">
                {formatMoneyMinor(dueToday, offering.currency)}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <form onSubmit={startCheckout} className="space-y-3">
            <input
              required
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="Your work email (no signup required)"
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#111215]"
            />
            <input
              type="text"
              value={clientCompany}
              onChange={(e) => setClientCompany(e.target.value)}
              placeholder="Company name (optional)"
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#111215]"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] py-3 text-xs font-medium hover:opacity-90 cursor-pointer"
            >
              <span>{busy ? "Preparing Workspace…" : "Continue to Milestone Funding"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="flex items-start gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 pt-1">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              Funds are held until you click Approve (7-day auto-release protection after delivery).
            </span>
          </div>
        </aside>
      </main>
    </div>
  );
}
