"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  FileCheck2,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  EnemContract,
  EnemOffering,
  FeeBearer,
  MarketplaceCurrency,
  PoWVisibility,
} from "@/lib/types";
import { formatMoneyMinor } from "@/lib/ledger";
import { Select } from "@/components/ui/Select";

interface LedgerBalance {
  currency: MarketplaceCurrency;
  heldMinor: number;
  payableMinor: number;
}

export default function OffersAndContractsPage() {
  const [offerings, setOfferings] = useState<EnemOffering[]>([]);
  const [contracts, setContracts] = useState<EnemContract[]>([]);
  const [balances, setBalances] = useState<LedgerBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create 1-Link Offering form
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offTitle, setOffTitle] = useState("");
  const [offSummary, setOffSummary] = useState("");
  const [offPrice, setOffPrice] = useState("1200");
  const [offCurrency, setOffCurrency] = useState<MarketplaceCurrency>("USD");
  const [offDays, setOffDays] = useState("7");
  const [offBearer, setOffBearer] = useState<FeeBearer>("split");
  const [offVisibility, setOffVisibility] = useState<PoWVisibility>("public_full");
  const [offScope, setOffScope] = useState(
    "Responsive Next.js build\nQA & Core Web Vitals check\nProduction deployment"
  );

  // Create Custom Contract form
  const [showContractForm, setShowContractForm] = useState(false);
  const [ctrTitle, setCtrTitle] = useState("");
  const [ctrClientEmail, setCtrClientEmail] = useState("");
  const [ctrCompany, setCtrCompany] = useState("");
  const [ctrAmount, setCtrAmount] = useState("800");
  const [ctrCurrency, setCtrCurrency] = useState<MarketplaceCurrency>("USD");

  // Delivery modal state
  const [delivering, setDelivering] = useState<{
    contractId: string;
    milestoneId: string;
    title: string;
  } | null>(null);
  const [delNote, setDelNote] = useState("");
  const [delUrl, setDelUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [offRes, ctrRes, ledRes] = await Promise.all([
        fetch("/api/offerings"),
        fetch("/api/contracts"),
        fetch("/api/ledger"),
      ]);
      const [offData, ctrData, ledData] = await Promise.all([
        offRes.json(),
        ctrRes.json(),
        ledRes.json(),
      ]);
      setOfferings(offData.offerings || []);
      setContracts(ctrData.contracts || []);
      setBalances(ledData.balances || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function copyText(id: string, path: string) {
    const url = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function createOffering(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/offerings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: offTitle,
          summary: offSummary,
          priceMajor: Number(offPrice),
          currency: offCurrency,
          turnaroundDays: Number(offDays),
          feeBearer: offBearer,
          defaultPowVisibility: offVisibility,
          scopeChecklist: offScope.split("\n").map((s) => s.trim()).filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create offering.");
        return;
      }
      setOfferings(data.offerings || []);
      setOffTitle("");
      setOffSummary("");
      setShowOfferForm(false);
    } finally {
      setBusy(false);
    }
  }

  async function deleteOffering(id: string) {
    const res = await fetch(`/api/offerings?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setOfferings(data.offerings || []);
    }
  }

  async function createContract(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: ctrTitle,
          clientEmail: ctrClientEmail,
          clientCompany: ctrCompany,
          amountMajor: Number(ctrAmount),
          currency: ctrCurrency,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create contract.");
        return;
      }
      setContracts(data.contracts || []);
      setCtrTitle("");
      setCtrClientEmail("");
      setCtrCompany("");
      setShowContractForm(false);
    } finally {
      setBusy(false);
    }
  }

  async function submitDelivery(e: React.FormEvent) {
    e.preventDefault();
    if (!delivering) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/contracts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "deliver",
          contractId: delivering.contractId,
          milestoneId: delivering.milestoneId,
          deliveryNote: delNote,
          externalUrl: delUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Delivery failed.");
        return;
      }
      setContracts(data.contracts || []);
      setDelivering(null);
      setDelNote("");
      setDelUrl("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-white/[0.06]">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-[#8A8F98]">
            ENEM Payment Protection
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-[#EDEDEF] mt-1">
            1-Link Offers &amp; Protected Contracts
          </h1>
          <p className="text-xs text-zinc-500 dark:text-[#8A8F98] mt-1">
            Publish zero-login checkout links, hold milestone funds in double-entry protection, and deliver SHA-256 verified work.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowOfferForm((v) => !v);
              setShowContractForm(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New 1-Link Offer</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowContractForm((v) => !v);
              setShowOfferForm(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#17181E] text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-[#1E2028] cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Custom Contract</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Double-Entry Ledger Balances */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-5 space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-zinc-500 dark:text-[#8A8F98]">
            Held in Protection
          </p>
          <p className="text-2xl font-mono font-semibold text-zinc-900 dark:text-white">
            {balances.length > 0
              ? balances
                  .map((b) => formatMoneyMinor(Math.max(0, b.heldMinor), b.currency))
                  .join(" · ")
              : "$0"}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#63666F]">
            Escrowed until client approval
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-5 space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-zinc-500 dark:text-[#8A8F98]">
            Released Payable
          </p>
          <p className="text-2xl font-mono font-semibold text-emerald-600 dark:text-emerald-400">
            {balances.length > 0
              ? balances
                  .map((b) => formatMoneyMinor(Math.max(0, b.payableMinor), b.currency))
                  .join(" · ")
              : "$0"}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#63666F]">
            Cleared via balanced ledger
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-5 space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-zinc-500 dark:text-[#8A8F98]">
            Active 1-Link Offers
          </p>
          <p className="text-2xl font-mono font-semibold text-zinc-900 dark:text-white">
            {offerings.length}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#63666F]">
            {contracts.length} total contracts
          </p>
        </div>
      </div>

      {/* Create 1-Link Offering Form */}
      {showOfferForm && (
        <form
          onSubmit={createOffering}
          className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            Create 1-Link Service Offering
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              value={offTitle}
              onChange={(e) => setOffTitle(e.target.value)}
              placeholder="Offer title (e.g. Next.js MVP Build)"
              className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <input
              required
              type="number"
              min="1"
              value={offPrice}
              onChange={(e) => setOffPrice(e.target.value)}
              placeholder="Price"
              className="px-3 py-2 text-xs font-mono rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <Select
              size="sm"
              ariaLabel="Offering currency"
              value={offCurrency}
              onChange={(v) => setOffCurrency(v as MarketplaceCurrency)}
              options={["USD", "EUR", "TZS", "KES"]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="number"
              min="1"
              value={offDays}
              onChange={(e) => setOffDays(e.target.value)}
              placeholder="Turnaround days"
              className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <Select
              size="sm"
              ariaLabel="Protection fee split"
              value={offBearer}
              onChange={(v) => setOffBearer(v as FeeBearer)}
              options={[
                { value: "split", label: "Fee: Split 50/50" },
                { value: "client", label: "Fee: Client pays" },
                { value: "creator", label: "Fee: Creator pays" },
              ]}
            />
            <Select
              size="sm"
              ariaLabel="Default PoW visibility"
              value={offVisibility}
              onChange={(v) => setOffVisibility(v as PoWVisibility)}
              options={[
                { value: "public_full", label: "PoW: Public Full" },
                { value: "nda_redacted", label: "PoW: NDA Redacted" },
                { value: "private_token", label: "PoW: Private Token" },
              ]}
            />
          </div>
          <textarea
            rows={2}
            value={offSummary}
            onChange={(e) => setOffSummary(e.target.value)}
            placeholder="Concise scope summary…"
            className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
          />
          <textarea
            rows={3}
            value={offScope}
            onChange={(e) => setOffScope(e.target.value)}
            placeholder="Scope checklist (one item per line)"
            className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowOfferForm(false)}
              className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
            >
              Publish 1-Link Offer
            </button>
          </div>
        </form>
      )}

      {/* Create Custom Contract Form */}
      {showContractForm && (
        <form
          onSubmit={createContract}
          className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            Create Protected Client Contract
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              value={ctrTitle}
              onChange={(e) => setCtrTitle(e.target.value)}
              placeholder="Contract title"
              className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <input
              required
              type="email"
              value={ctrClientEmail}
              onChange={(e) => setCtrClientEmail(e.target.value)}
              placeholder="Client email"
              className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <input
              value={ctrCompany}
              onChange={(e) => setCtrCompany(e.target.value)}
              placeholder="Client company (optional)"
              className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input
              required
              type="number"
              min="1"
              value={ctrAmount}
              onChange={(e) => setCtrAmount(e.target.value)}
              placeholder="Milestone amount"
              className="px-3 py-2 text-xs font-mono rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <Select
              size="sm"
              ariaLabel="Contract currency"
              value={ctrCurrency}
              onChange={(v) => setCtrCurrency(v as MarketplaceCurrency)}
              options={["USD", "EUR", "TZS", "KES"]}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowContractForm(false)}
              className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
            >
              Generate Client Checkout Link
            </button>
          </div>
        </form>
      )}

      {/* 1-Link Offerings Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
          Your 1-Link Service Offerings
        </h2>
        {loading ? (
          <p className="text-xs text-zinc-500">Loading offerings…</p>
        ) : offerings.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-8 text-center text-xs text-zinc-500">
            No 1-link offerings yet. Click &ldquo;New 1-Link Offer&rdquo; to publish a shareable checkout page.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offerings.map((off) => {
              const path = `/offer/${off.creatorHandle}/${off.slug}`;
              return (
                <div
                  key={off.id}
                  className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                          {off.title}
                        </h3>
                        <p className="text-[11px] font-mono text-zinc-500 dark:text-[#8A8F98] mt-0.5">
                          {formatMoneyMinor(off.priceMinor, off.currency)} · {off.turnaroundDays}d turnaround · {off.revisionLimit} revisions
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteOffering(off.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {off.summary && (
                      <p className="text-xs text-zinc-600 dark:text-[#8A8F98]">
                        {off.summary}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100 dark:border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => copyText(off.id, path)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                    >
                      {copiedId === off.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Copied link</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{path}</span>
                        </>
                      )}
                    </button>
                    <Link
                      href={path}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-900 dark:text-white hover:underline"
                    >
                      <span>Preview</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Protected Contracts & Milestones */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
          Protected Contracts &amp; Milestones
        </h2>
        {contracts.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-8 text-center text-xs text-zinc-500">
            No contracts yet. Create a custom contract or wait for a client to fund a 1-link offer.
          </div>
        ) : (
          <div className="space-y-3">
            {contracts.map((c) => {
              const ms = c.milestones[0];
              const clientPath = `/c/${c.checkoutToken}`;
              return (
                <div
                  key={c.id}
                  className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300">
                          {c.contractCode}
                        </span>
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
                          {c.title}
                        </h3>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-[#8A8F98] mt-1">
                        Client: {c.clientCompany ? `${c.clientCompany} (${c.clientEmail})` : c.clientEmail} · {formatMoneyMinor(c.totalAmountMinor, c.currency)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(c.id, clientPath)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-white/[0.04] cursor-pointer"
                      >
                        {copiedId === c.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === c.id ? "Copied" : "Client Link"}</span>
                      </button>
                      <Link
                        href={clientPath}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-white/[0.06] text-xs font-medium text-zinc-900 dark:text-white hover:opacity-90"
                      >
                        <span>Open Client View</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {ms && (
                    <div className="rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50 dark:bg-[#0B0C0F] p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Lock className="w-3.5 h-3.5 text-zinc-500" />
                          <span className="text-xs font-medium text-zinc-900 dark:text-white">
                            {ms.title}
                          </span>
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border border-zinc-300 dark:border-white/15 text-zinc-700 dark:text-zinc-300">
                            {ms.status.replace(/_/g, " ")}
                          </span>
                        </div>
                        {ms.deliveries[0] && (
                          <p className="text-[11px] font-mono text-zinc-500">
                            SHA-256: {ms.deliveries[0].bundleSha256.slice(0, 16)}…
                          </p>
                        )}
                      </div>

                      {(ms.status === "funded_held" || ms.status === "revision_requested") && (
                        <button
                          type="button"
                          onClick={() =>
                            setDelivering({
                              contractId: c.id,
                              milestoneId: ms.id,
                              title: ms.title,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit Delivery</span>
                        </button>
                      )}
                      {ms.status === "approved" && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="w-4 h-4" />
                          Released &amp; PoW Minted
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Delivery Submission Modal */}
      {delivering && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={submitDelivery}
            className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#17181E] p-6 space-y-4"
          >
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Submit Delivery — {delivering.title}
            </h3>
            <textarea
              required
              rows={3}
              value={delNote}
              onChange={(e) => setDelNote(e.target.value)}
              placeholder="Summarize completed deliverables and preview instructions…"
              className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <input
              type="url"
              value={delUrl}
              onChange={(e) => setDelUrl(e.target.value)}
              placeholder="Live preview / repository URL (optional)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDelivering(null)}
                className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
              >
                {busy ? "Hashing & Submitting…" : "Submit SHA-256 Delivery"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
