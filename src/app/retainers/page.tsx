"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Play, Plus, Repeat } from "lucide-react";
import {
  EnemRetainer,
  MarketplaceCurrency,
  RetainerInterval,
} from "@/lib/types";
import { formatMoneyMinor } from "@/lib/ledger";
import { Select } from "@/components/ui/Select";

export default function RetainersPage() {
  const [retainers, setRetainers] = useState<EnemRetainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [amount, setAmount] = useState("1500");
  const [currency, setCurrency] = useState<MarketplaceCurrency>("USD");
  const [interval, setInterval] = useState<RetainerInterval>("monthly");
  const [busy, setBusy] = useState(false);

  const loadRetainers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/retainers");
      const data = await res.json();
      setRetainers(data.retainers || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRetainers();
  }, [loadRetainers]);

  async function createRetainer(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/retainers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          clientEmail,
          amountMajor: Number(amount),
          currency,
          billingInterval: interval,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setRetainers(data.retainers || []);
        setTitle("");
        setClientEmail("");
        setShowForm(false);
      }
    } finally {
      setBusy(false);
    }
  }

  async function runCycle(id: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/retainers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "runCycle" }),
      });
      if (res.ok) {
        const data = await res.json();
        setRetainers(data.retainers || []);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-white/[0.06]">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-[#8A8F98]">
            Recurring Revenue
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-[#EDEDEF] mt-1">
            Repeat Retainers
          </h1>
          <p className="text-xs text-zinc-500 dark:text-[#8A8F98] mt-1">
            Platform protection fee automatically drops from 3.5% to 1.5% starting on billing cycle #3 with the same client.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Retainer</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={createRetainer}
          className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-6 space-y-4"
        >
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
            Create Recurring Retainer
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Retainer title"
              className="lg:col-span-2 px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <input
              required
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              placeholder="Client email"
              className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <input
              required
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount"
              className="px-3 py-2 text-xs font-mono rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <Select
                size="sm"
                ariaLabel="Retainer currency"
                value={currency}
                onChange={(v) => setCurrency(v as MarketplaceCurrency)}
                options={["USD", "EUR", "TZS", "KES"]}
              />
              <Select
                size="sm"
                ariaLabel="Billing interval"
                value={interval}
                onChange={(v) => setInterval(v as RetainerInterval)}
                options={[
                  { value: "monthly", label: "Monthly" },
                  { value: "biweekly", label: "Biweekly" },
                ]}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
            >
              Create Retainer
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-xs text-zinc-500">Loading retainers…</p>
      ) : retainers.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-10 text-center space-y-2">
          <Repeat className="w-8 h-8 mx-auto text-zinc-400" />
          <p className="text-sm font-medium text-zinc-900 dark:text-white">
            No active retainers yet
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#8A8F98]">
            Invite a repeat client to start automated billing with the 1.5% loyalty fee tier.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {retainers.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                    {r.title}
                  </h2>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300">
                    {r.billingInterval}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    {(r.platformFeeBps / 100).toFixed(1)}% fee {r.cyclesCompleted >= 3 ? "(Loyalty)" : ""}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98]">
                  {r.clientEmail} · {formatMoneyMinor(r.amountMinor, r.currency)} · {r.cyclesCompleted} cycles completed
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => runCycle(r.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#17181E] hover:bg-zinc-100 dark:hover:bg-[#1E2028] text-xs font-medium text-zinc-900 dark:text-white cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Process Billing Cycle</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
