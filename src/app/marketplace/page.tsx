"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Store, Tag } from "lucide-react";
import {
  MarketplaceCategory,
  MarketplaceCurrency,
  OnaListing,
} from "@/lib/types";
import { SectionHeader, SurfaceCard } from "@/components/ui/Card";
import { CategoryPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const CATEGORIES: ("All" | MarketplaceCategory)[] = [
  "All",
  "Agriculture",
  "Digital",
  "Education",
  "Creative services",
  "Technology",
  "Other",
];

const CURRENCIES: MarketplaceCurrency[] = ["TZS", "USD", "KES", "EUR"];

export default function MarketplacePage() {
  const [items, setItems] = useState<OnaListing[]>([]);
  const [note, setNote] = useState("Loading marketplace…");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [showForm, setShowForm] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<MarketplaceCurrency>("TZS");
  const [kind, setKind] = useState<MarketplaceCategory>("Agriculture");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/marketplace");
      const data = await res.json();
      setSignedIn(Boolean(data.signedIn));
      setItems(data.listings || []);
      setNote(
        data.listings?.length
          ? ""
          : "No listings yet. Be the first to publish an offer."
      );
    } catch {
      setNote("Unable to load marketplace listings.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      items.filter(
        (x) =>
          (category === "All" || x.category === category) &&
          `${x.title} ${x.description}`
            .toLowerCase()
            .includes(search.toLowerCase())
      ),
    [items, category, search]
  );

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || Number(price) < 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/marketplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          price: Number(price),
          currency,
          category: kind,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not publish listing.");
      setTitle("");
      setDescription("");
      setPrice("");
      setShowForm(false);
      setItems(data.listings || []);
    } catch (err) {
      setNote(
        err instanceof Error ? err.message : "Could not publish listing."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="MODULE 04 / COMMERCE & OPPORTUNITY"
        title="ONA Marketplace"
        subtitle="Discover products and services, explore new opportunities and publish your own offers."
        action={
          <Button
            type="button"
            onClick={() => setShowForm((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showForm ? "Close form" : "Create listing"}</span>
          </Button>
        }
      />

      {showForm && (
        <SurfaceCard className="p-5 sm:p-6 space-y-4 animate-enter">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
            Publish a listing
          </h2>
          <form
            onSubmit={publish}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
          >
            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                Listing title
              </span>
              <input
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What are you offering?"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                Category
              </span>
              <select
                value={kind}
                onChange={(e) =>
                  setKind(e.target.value as MarketplaceCategory)
                }
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                Description
              </span>
              <textarea
                rows={3}
                maxLength={3000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the product or service clearly…"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                Price
              </span>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                Currency
              </span>
              <select
                value={currency}
                onChange={(e) =>
                  setCurrency(e.target.value as MarketplaceCurrency)
                }
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </label>

            <div className="sm:col-span-2 flex items-center gap-3 pt-1">
              <Button type="submit" loading={busy} disabled={!signedIn}>
                {busy ? "Publishing…" : "Publish listing"}
              </Button>
              {!signedIn && (
                <span className="text-xs text-zinc-500">
                  Sign in from Account to publish.
                </span>
              )}
            </div>
          </form>
        </SurfaceCard>
      )}

      {/* Search & Category Filter Pills */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products and services…"
              className="w-full pl-9 pr-4 py-2 text-xs rounded-full border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
            />
          </div>
          <span className="text-xs font-mono text-zinc-400 dark:text-[#63666F] tabular-nums">
            {filtered.length} listing{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const active = category === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D]"
                    : "bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] text-zinc-600 dark:text-[#8A8F98] hover:bg-zinc-50 dark:hover:bg-[#17181E]"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <SurfaceCard className="p-10 text-center text-xs text-zinc-500 dark:text-[#8A8F98] space-y-2">
          <Store className="w-5 h-5 mx-auto text-zinc-400" />
          <p>{note || "No matching listings found."}</p>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((x) => (
            <SurfaceCard
              key={x.id}
              interactive
              className="p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] flex items-center justify-center text-zinc-600 dark:text-zinc-300">
                    <Tag className="w-4 h-4" />
                  </div>
                  <CategoryPill label={x.category} />
                </div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  {x.title}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98] leading-relaxed min-h-[36px]">
                  {x.description || "No description provided."}
                </p>
              </div>
              <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.05] flex items-center justify-between text-xs">
                <strong className="text-sm font-semibold font-mono text-zinc-900 dark:text-[#EDEDEF] tabular-nums">
                  {x.currency} {Number(x.price).toLocaleString()}
                </strong>
                <span className="text-[11px] font-mono text-zinc-400 dark:text-[#63666F]">
                  {new Date(x.createdAt).toLocaleDateString()}
                </span>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}

      <p className="text-[11px] text-zinc-500 dark:text-[#8A8F98] bg-white dark:bg-[#111216] border border-zinc-200/80 dark:border-white/[0.07] rounded-xl p-3.5">
        This MVP displays listings only. Buyers and sellers arrange transactions
        independently; checkout and payment collection are not enabled.
      </p>
    </div>
  );
}
