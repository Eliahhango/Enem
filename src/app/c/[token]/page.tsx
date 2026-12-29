"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Lock,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { EnemContract, EnemPoWCard, PoWVisibility } from "@/lib/types";
import { computeProtectionFee, formatMoneyMinor } from "@/lib/ledger";
import { Select } from "@/components/ui/Select";

export default function ClientContractWorkspacePage() {
  const params = useParams<{ token: string }>();
  const [contract, setContract] = useState<EnemContract | null>(null);
  const [powCards, setPowCards] = useState<EnemPoWCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visibility, setVisibility] = useState<PoWVisibility>("public_full");
  const [endorsement, setEndorsement] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  const loadContract = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/contracts?token=${encodeURIComponent(params.token)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Contract not found.");
      } else {
        setContract(data.contract);
        setPowCards(data.powCards || []);
        setVisibility(data.contract.powVisibility || "public_full");
      }
    } finally {
      setLoading(false);
    }
  }, [params.token]);

  useEffect(() => {
    const saved = localStorage.getItem("ona_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
    loadContract();
  }, [loadContract]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("ona_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  async function runAction(
    action: "fund" | "requestRevision" | "approve" | "dispute"
  ) {
    if (!contract) return;
    const ms = contract.milestones[0];
    if (!ms) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/contracts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          checkoutToken: contract.checkoutToken,
          milestoneId: ms.id,
          visibility,
          endorsement,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Action failed.");
        return;
      }
      setContract(data.contract);
      if (data.powCard) {
        setPowCards((prev) => [data.powCard, ...prev]);
      }
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#111215] flex items-center justify-center text-xs text-zinc-500">
        Loading client milestone workspace…
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#111215] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-sm text-zinc-900 dark:text-white">{error || "Contract not found."}</p>
        <Link href="/" className="text-xs underline text-zinc-500">
          Back to ENEM
        </Link>
      </div>
    );
  }

  const ms = contract.milestones[0];
  const fee = computeProtectionFee(
    ms.amountMinor,
    ms.currency,
    contract.feeBearer
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#111215] text-zinc-900 dark:text-[#EDEDEF]">
      <header className="border-b border-zinc-200 dark:border-white/[0.08] px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-semibold text-sm">
              ENEM
            </Link>
            <span className="text-[11px] font-mono text-zinc-500">
              {contract.contractCode}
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

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#17181C] p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-zinc-500">
                Creator: @{contract.creatorHandle} · Client: {contract.clientEmail}
              </p>
              <h1 className="text-xl font-semibold text-zinc-900 dark:text-white mt-1">
                {contract.title}
              </h1>
            </div>
            <span className="text-[11px] font-mono uppercase px-3 py-1 rounded-full border border-zinc-300 dark:border-white/15">
              {ms.status.replace(/_/g, " ")}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-200 dark:border-white/[0.06] text-xs">
            <div>
              <p className="text-zinc-500">Milestone Amount</p>
              <p className="font-mono font-semibold text-sm mt-0.5">
                {formatMoneyMinor(ms.amountMinor, ms.currency)}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">Client Protection Fee</p>
              <p className="font-mono font-semibold text-sm mt-0.5">
                {formatMoneyMinor(fee.clientFeeMinor, ms.currency)}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">Revisions Remaining</p>
              <p className="font-mono font-semibold text-sm mt-0.5">
                {Math.max(0, ms.revisionLimit - ms.revisionsUsed)} of {ms.revisionLimit}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-500">
            {error}
          </div>
        )}

        {/* Pending Funding */}
        {ms.status === "pending_funding" && (
          <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181C] p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Lock className="w-4 h-4 text-emerald-500" />
              <span>Fund Milestone into Protected Holding</span>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Your funds are recorded in our double-entry ledger and held securely until you approve the submitted delivery.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction("fund")}
              className="px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
            >
              {busy
                ? "Capturing Funds…"
                : `Fund ${formatMoneyMinor(
                    ms.amountMinor + fee.clientFeeMinor,
                    ms.currency
                  )} & Start Work`}
            </button>
          </div>
        )}

        {/* Funded & Awaiting Delivery */}
        {(ms.status === "funded_held" || ms.status === "revision_requested") && (
          <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181C] p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Funds Protected — Awaiting Creator Delivery</span>
            </div>
            <p className="text-xs text-zinc-500">
              @{contract.creatorHandle} has been notified to submit the deliverable bundle. You can also approve early below if work was delivered externally.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction("approve")}
              className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-white/10 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-white/[0.04] cursor-pointer"
            >
              Approve &amp; Release Early
            </button>
          </div>
        )}

        {/* Delivered — Client Inspection & Approval */}
        {ms.status === "delivered" && ms.deliveries[0] && (
          <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181C] p-6 space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                Delivery v{ms.deliveries[0].versionNo} Submitted · Auto-releases in {contract.autoReleaseDays} days
              </p>
              <p className="text-sm text-zinc-800 dark:text-zinc-200">
                {ms.deliveries[0].deliveryNote}
              </p>
              <p className="text-[11px] font-mono text-zinc-500">
                SHA-256: {ms.deliveries[0].bundleSha256}
              </p>
              {ms.deliveries[0].externalUrl && (
                <a
                  href={ms.deliveries[0].externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs underline text-zinc-900 dark:text-white pt-1"
                >
                  Open Live Preview <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-white/[0.06] space-y-3">
              <label className="block text-xs font-medium">
                Proof-of-Work Privacy Permission
              </label>
              <Select
                size="sm"
                ariaLabel="PoW privacy permission"
                value={visibility}
                onChange={(v) => setVisibility(v as PoWVisibility)}
                options={[
                  { value: "public_full", label: "Public Showcase (Show company & scope)" },
                  { value: "nda_redacted", label: "NDA-Safe Verified Card (Hide company/files)" },
                  { value: "private_token", label: "Private Token Only" },
                ]}
              />
              <input
                type="text"
                value={endorsement}
                onChange={(e) => setEndorsement(e.target.value)}
                placeholder="Optional 1-line client endorsement…"
                className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0C0F]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy || ms.revisionsUsed >= ms.revisionLimit}
                  onClick={() => runAction("requestRevision")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-white/10 text-xs font-medium disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Request Revision</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction("dispute")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/30 text-rose-500 text-xs font-medium cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Open Dispute</span>
                </button>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => runAction("approve")}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve &amp; Release Funds</span>
              </button>
            </div>
          </div>
        )}

        {/* Approved + Minted PoW */}
        {ms.status === "approved" && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <span>Milestone Approved &amp; Funds Released</span>
            </div>
            {powCards[0] && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs font-mono">
                  Minted Cryptographic PoW: {powCards[0].powCode}
                </span>
                <Link
                  href={`/verify/${powCards[0].powCode}`}
                  className="inline-flex items-center gap-1 text-xs font-medium underline"
                >
                  <span>View Verified Certificate</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
