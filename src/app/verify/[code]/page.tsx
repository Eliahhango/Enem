"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";

interface VerifiedPayload {
  powCode: string;
  verified: boolean;
  visibility: string;
  creatorHandle: string;
  creatorName: string;
  title: string;
  category: string;
  amountBand: string;
  onTimeDelivered: boolean;
  clientDisplayName?: string;
  clientDomainBadge?: string;
  clientEndorsement?: string;
  payloadSha256: string;
  ed25519Signature: string;
  signingKeyId: string;
  canonicalPayload: Record<string, unknown>;
  mintedAt: string;
}

export default function VerifyPoWPage() {
  const params = useParams<{ code: string }>();
  const [data, setData] = useState<VerifiedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showProof, setShowProof] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const verify = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const search = window.location.search;
      const res = await fetch(
        `/api/pow/${encodeURIComponent(params.code)}/verify${search}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to verify Proof-of-Work card.");
      } else {
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [params.code]);

  useEffect(() => {
    const saved = localStorage.getItem("ona_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
    verify();
  }, [verify]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("ona_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#111215] text-zinc-900 dark:text-[#EDEDEF]">
      <header className="border-b border-zinc-200 dark:border-white/[0.08] px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <Link href="/" className="font-semibold text-sm">
            ENEM · Verification Ledger
          </Link>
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

      <main className="max-w-3xl mx-auto px-6 py-12">
        {loading ? (
          <p className="text-xs font-mono text-zinc-500">
            Verifying Ed25519 signature…
          </p>
        ) : error || !data ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] p-8 text-center space-y-3">
            <p className="text-sm font-medium">{error || "Record not found."}</p>
            <Link href="/" className="text-xs underline text-zinc-500">
              Back to ENEM
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#17181C] p-7 sm:p-9 space-y-7">
            {/* Top Seal */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-mono uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-400">
                    {data.verified ? "Verified Paid Delivery" : "Signature Invalid"}
                  </p>
                  <p className="text-sm font-mono font-semibold mt-0.5">
                    {data.powCode}
                  </p>
                </div>
              </div>

              <span className="text-[11px] font-mono px-3 py-1 rounded-full border border-zinc-300 dark:border-white/15">
                @{data.creatorHandle}
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
                {data.title}
              </h1>
              {data.clientEndorsement && (
                <blockquote className="text-sm italic text-zinc-600 dark:text-zinc-300 border-l-2 border-zinc-300 dark:border-white/20 pl-3 pt-1">
                  &ldquo;{data.clientEndorsement}&rdquo;
                </blockquote>
              )}
            </div>

            {/* Metadata Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Delivery", value: data.onTimeDelivered ? "On-Time" : "Completed" },
                { label: "Budget Band", value: data.amountBand },
                { label: "Client", value: data.clientDisplayName || data.clientDomainBadge || "Verified" },
                { label: "Minted", value: new Date(data.mintedAt).toLocaleDateString() },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111215] p-3.5"
                >
                  <p className="text-[11px] text-zinc-500">{m.label}</p>
                  <p className="text-xs font-mono font-medium mt-1 truncate">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Expandable Cryptographic Proof Drawer */}
            <div className="border border-zinc-200 dark:border-white/[0.08] rounded-xl overflow-hidden bg-white dark:bg-[#111215]">
              <button
                type="button"
                onClick={() => setShowProof((v) => !v)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Cryptographic Proof ({data.signingKeyId})
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    showProof ? "rotate-180" : ""
                  }`}
                />
              </button>

              {showProof && (
                <div className="px-4 pb-4 pt-2 border-t border-zinc-200 dark:border-white/[0.06] space-y-2.5 text-[11px] font-mono text-zinc-500 break-all">
                  <div>
                    <span className="text-zinc-400">SHA-256 Digest:</span>
                    <p className="text-zinc-800 dark:text-zinc-200">{data.payloadSha256}</p>
                  </div>
                  <div>
                    <span className="text-zinc-400">Ed25519 Signature:</span>
                    <p className="text-zinc-800 dark:text-zinc-200">{data.ed25519Signature}</p>
                  </div>
                  <button
                    type="button"
                    onClick={verify}
                    className="mt-1 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white hover:bg-zinc-50 dark:hover:bg-white/[0.04] cursor-pointer"
                  >
                    Re-Verify Signature
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
