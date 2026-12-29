"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Check, Copy, ShieldCheck } from "lucide-react";
import { EnemPoWCard, PoWVisibility } from "@/lib/types";
import { Select } from "@/components/ui/Select";

interface PoWCardWithSig extends EnemPoWCard {
  signatureValid?: boolean;
}

export default function PortfolioPoWPage() {
  const [cards, setCards] = useState<PoWCardWithSig[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadCards = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/pow");
      const data = await res.json();
      setCards(data.powCards || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  async function updateVisibility(id: string, visibility: PoWVisibility) {
    const res = await fetch("/api/pow", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, visibility }),
    });
    if (res.ok) {
      await loadCards();
    }
  }

  function copyEmbed(card: PoWCardWithSig) {
    const url = `${window.location.origin}/verify/${card.powCode}`;
    const md = `[![Verified on ENEM (${card.powCode})](https://img.shields.io/badge/ENEM-Verified_${card.powCode}-111113)](${url})`;
    navigator.clipboard?.writeText(md);
    setCopiedCode(card.powCode);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-zinc-200 dark:border-white/[0.06]">
        <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-[#8A8F98]">
          Cryptographic Proof-of-Work
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-[#EDEDEF] mt-1">
          Verified PoW Portfolio
        </h1>
        <p className="text-xs text-zinc-500 dark:text-[#8A8F98] mt-1">
          Every approved milestone automatically mints an Ed25519-signed Proof-of-Work certificate with 3-tier privacy controls.
        </p>
      </div>

      {loading ? (
        <p className="text-xs text-zinc-500">Loading verified PoW records…</p>
      ) : cards.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-10 text-center space-y-3">
          <BadgeCheck className="w-8 h-8 mx-auto text-zinc-400" />
          <p className="text-sm font-medium text-zinc-900 dark:text-white">
            No Proof-of-Work cards minted yet
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#8A8F98] max-w-md mx-auto">
            Once a client approves a funded milestone in Offers &amp; Contracts, your signed PoW card will appear here automatically.
          </p>
          <Link
            href="/offers"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium"
          >
            <span>Go to Offers &amp; Contracts</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {cards.map((card) => (
            <div
              key={card.id}
              className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      <ShieldCheck className="w-3 h-3" />
                      {card.powCode}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-500">
                      {card.amountBand}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-zinc-900 dark:text-white pt-1">
                    {card.title}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-[#8A8F98]">
                    {card.clientDomainBadge} · {card.onTimeDelivered ? "On-Time Delivery" : "Delivered"}
                  </p>
                </div>

                <Select
                  size="xs"
                  ariaLabel={`Visibility for ${card.powCode}`}
                  value={card.visibility}
                  onChange={(v) => updateVisibility(card.id, v as PoWVisibility)}
                  options={[
                    { value: "public_full", label: "Public Full" },
                    { value: "nda_redacted", label: "NDA Redacted" },
                    { value: "private_token", label: "Private Token" },
                  ]}
                  className="w-36"
                />
              </div>

              {card.clientEndorsement && (
                <blockquote className="text-xs italic text-zinc-600 dark:text-zinc-300 border-l-2 border-zinc-300 dark:border-white/20 pl-3">
                  &ldquo;{card.clientEndorsement}&rdquo;
                </blockquote>
              )}

              <div className="rounded-xl bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] p-3 font-mono text-[11px] text-zinc-500 space-y-1">
                <p className="truncate">SHA-256: {card.payloadSha256}</p>
                <p className="truncate">Ed25519: {card.ed25519Signature}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => copyEmbed(card)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  {copiedCode === card.powCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Copied Markdown Badge</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Embed Badge</span>
                    </>
                  )}
                </button>

                <Link
                  href={
                    card.visibility === "private_token"
                      ? `/verify/${card.powCode}?token=${card.privateShareToken}`
                      : `/verify/${card.powCode}`
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-900 dark:text-white hover:underline"
                >
                  <span>Verify Certificate</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
