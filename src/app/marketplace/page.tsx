"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Select } from "@/components/ui/Select";
import {
  ArrowUpRight,
  Check,
  Loader2,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  EnemListing,
  MarketplaceCategory,
  MarketplaceCurrency,
} from "@/lib/types";

const CATEGORIES: ("All" | MarketplaceCategory)[] = [
  "All",
  "Technology",
  "Agriculture",
  "Creative services",
  "Education",
  "Digital",
  "Other",
];

const CURRENCIES: MarketplaceCurrency[] = ["USD", "EUR", "TZS", "KES"];

interface BagItem {
  listing: EnemListing;
  qty: number;
}

export default function MarketplacePage() {
  const [items, setItems] = useState<EnemListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [signedIn, setSignedIn] = useState(false);

  // Apple-style drawers & modals
  const [inspectItem, setInspectItem] = useState<EnemListing | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [checkingOut, setCheckingOut] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState("");

  // Publish modal
  const [showPublish, setShowPublish] = useState(false);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<MarketplaceCurrency>("USD");
  const [kind, setKind] = useState<MarketplaceCategory>("Technology");
  const [busy, setBusy] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/marketplace");
      const data = await res.json();
      setSignedIn(Boolean(data.signedIn));
      setItems(data.listings || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onUpdate = () => load();
    window.addEventListener("enem:workspace-updated", onUpdate);
    return () => window.removeEventListener("enem:workspace-updated", onUpdate);
  }, [load]);

  async function draftListingWithAi() {
    if (draftingAi) return;
    setDraftingAi(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "draft",
          target: "marketplace",
          input: { title: title || "Digital Product", category: kind },
        }),
      });
      const data = await res.json();
      if (res.ok && data.draft) {
        if (data.draft.tagline) setTagline(data.draft.tagline);
        if (data.draft.description) setDescription(data.draft.description);
      }
    } finally {
      setDraftingAi(false);
    }
  }

  const filtered = useMemo(
    () =>
      items.filter(
        (x) =>
          (category === "All" || x.category === category) &&
          `${x.title} ${x.tagline} ${x.description}`
            .toLowerCase()
            .includes(search.toLowerCase())
      ),
    [items, category, search]
  );

  const featured = useMemo(
    () => filtered.find((x) => x.featured) || filtered[0] || null,
    [filtered]
  );

  const secondaryItems = useMemo(
    () => filtered.filter((x) => x.id !== featured?.id),
    [filtered, featured]
  );

  function addToBag(listing: EnemListing) {
    setBag((prev) => {
      const existing = prev.find((i) => i.listing.id === listing.id);
      if (existing) {
        return prev.map((i) =>
          i.listing.id === listing.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { listing, qty: 1 }];
    });
    setBagOpen(true);
  }

  function removeFromBag(listingId: string) {
    setBag((prev) => prev.filter((i) => i.listing.id !== listingId));
  }

  function updateQty(listingId: string, delta: number) {
    setBag((prev) =>
      prev
        .map((i) =>
          i.listing.id === listingId ? { ...i, qty: i.qty + delta } : i
        )
        .filter((i) => i.qty > 0)
    );
  }

  async function checkoutBag() {
    if (!bag.length || checkingOut) return;
    setCheckingOut(true);
    try {
      const res = await fetch("/api/marketplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "checkout",
          items: bag.map((b) => ({
            listingId: b.listing.id,
            title: b.listing.title,
            price: b.listing.price,
            currency: b.listing.currency,
            qty: b.qty,
          })),
        }),
      });
      if (res.ok) {
        setBag([]);
        setOrderSuccess("Order confirmed and saved to your ENEM workspace.");
        setTimeout(() => setOrderSuccess(""), 3500);
      }
    } finally {
      setCheckingOut(false);
    }
  }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || Number(price) < 0 || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/marketplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          tagline: tagline.trim(),
          description: description.trim(),
          price: Number(price),
          currency,
          category: kind,
        }),
      });
      const data = await res.json();
      if (res.ok && data.listings) {
        setItems(data.listings);
        setTitle("");
        setTagline("");
        setDescription("");
        setPrice("");
        setShowPublish(false);
      }
    } finally {
      setBusy(false);
    }
  }

  const totalBagCount = bag.reduce((s, b) => s + b.qty, 0);

  return (
    <div className="space-y-7">
      {/* Apple-Style Top Store Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-zinc-200/80 dark:border-white/[0.06]">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-zinc-900 dark:text-[#EDEDEF] leading-tight">
            Store
          </h1>
          <p className="text-[13px] text-zinc-500 dark:text-[#8A8F98] mt-1">
            The best way to discover products, tools, and services across ENEM.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.09] bg-white dark:bg-[#121318] hover:bg-zinc-50 dark:hover:bg-[#191B22] text-xs font-medium text-zinc-800 dark:text-[#EDEDEF] cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Bag</span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-white/[0.08]">
              {totalBagCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowPublish(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Publish Offer</span>
          </button>
        </div>
      </div>

      {/* Horizontal Category Shelf + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => {
            const active = category === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D]"
                    : "bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.07] text-zinc-600 dark:text-[#8A8F98] hover:text-zinc-900 dark:hover:text-[#EDEDEF]"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-zinc-400 dark:text-[#52555E] absolute left-3 top-2.5" />
          <input
            id="store-search"
            name="store-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Store…"
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-full border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none focus:border-zinc-400 dark:focus:border-white/[0.2]"
          />
        </div>
      </div>

      {/* Apple-Style Hero Product Spotlight */}
      {loading ? (
        <div className="h-64 rounded-2xl border border-zinc-200/70 dark:border-white/[0.06] bg-white dark:bg-[#111216] animate-pulse" />
      ) : !featured ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-white/[0.12] p-12 text-center text-xs text-zinc-500">
          No products match your filter.
        </div>
      ) : (
        <>
          <section className="relative overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-gradient-to-b from-white to-zinc-50/70 dark:from-[#14151B] dark:to-[#0E0F13] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] p-8 sm:p-12 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/20 text-[11px] font-semibold uppercase tracking-[0.1em] text-indigo-600 dark:text-indigo-400">
              <span>{featured.category}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-[#F4F4F5]">
              {featured.title}
            </h2>
            <p className="text-sm sm:text-base text-zinc-500 dark:text-[#8A8F98] max-w-xl mx-auto leading-relaxed">
              {featured.tagline || featured.description}
            </p>
            <p className="text-sm font-mono font-semibold text-zinc-800 dark:text-zinc-200 tabular-nums">
              From {featured.currency} {Number(featured.price).toLocaleString()}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setInspectItem(featured)}
                className="px-5 py-2 rounded-full border border-zinc-300 dark:border-white/[0.15] hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-xs font-medium text-zinc-800 dark:text-[#EDEDEF] transition-colors cursor-pointer"
              >
                Learn more
              </button>
              <button
                type="button"
                onClick={() => addToBag(featured)}
                className="px-6 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
              >
                Buy
              </button>
            </div>
          </section>

          {/* 2/3-Column Product Discovery Grid */}
          {secondaryItems.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {secondaryItems.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] hover:border-zinc-300 dark:hover:border-white/[0.16] hover:-translate-y-0.5 hover:shadow-md dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-6 flex flex-col justify-between space-y-5 transition-all"
                >
                  <div className="space-y-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
                      {item.category}
                    </span>
                    <h3 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-[#EDEDEF]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-[#8A8F98] leading-relaxed">
                      {item.tagline || item.description}
                    </p>
                    {item.specs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.specs.slice(0, 3).map((sp) => (
                          <span
                            key={sp}
                            className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-white/[0.05] text-[10px] font-medium text-zinc-600 dark:text-zinc-300"
                          >
                            {sp}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-zinc-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold font-mono tabular-nums text-zinc-900 dark:text-[#EDEDEF]">
                      {item.currency} {Number(item.price).toLocaleString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectItem(item)}
                        className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Learn more
                      </button>
                      <button
                        type="button"
                        onClick={() => addToBag(item)}
                        className="px-3 py-1 rounded-full bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] text-[11px] font-semibold cursor-pointer"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Product Detail Drawer */}
      {inspectItem && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
          onClick={() => setInspectItem(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#111216] h-full border-l border-zinc-200 dark:border-white/[0.08] p-6 flex flex-col justify-between animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {inspectItem.category}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectItem(null)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-[#EDEDEF]">
                  {inspectItem.title}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-[#8A8F98] mt-1">
                  {inspectItem.tagline}
                </p>
              </div>

              <p className="text-sm text-zinc-700 dark:text-[#D4D4D8] leading-relaxed">
                {inspectItem.description}
              </p>

              {inspectItem.specs.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    What&apos;s included
                  </p>
                  <ul className="space-y-2">
                    {inspectItem.specs.map((sp) => (
                      <li
                        key={sp}
                        className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{sp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-white/[0.08] flex items-center justify-between">
              <span className="text-lg font-semibold font-mono tabular-nums text-zinc-900 dark:text-[#EDEDEF]">
                {inspectItem.currency}{" "}
                {Number(inspectItem.price).toLocaleString()}
              </span>
              <button
                type="button"
                onClick={() => {
                  const target = inspectItem;
                  setInspectItem(null);
                  addToBag(target);
                }}
                className="px-5 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Add to Bag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shopping Bag Drawer */}
      {bagOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end"
          onClick={() => setBagOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#111216] h-full border-l border-zinc-200 dark:border-white/[0.08] p-6 flex flex-col justify-between animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-white/[0.06]">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  Your Bag ({totalBagCount})
                </h2>
                <button
                  type="button"
                  onClick={() => setBagOpen(false)}
                  className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {orderSuccess && (
                <div className="rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  {orderSuccess}
                </div>
              )}

              {bag.length === 0 ? (
                <p className="text-xs text-zinc-500 py-8 text-center">
                  Your bag is empty.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                  {bag.map(({ listing, qty }) => (
                    <div
                      key={listing.id}
                      className="py-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-zinc-900 dark:text-[#EDEDEF]">
                          {listing.title}
                        </p>
                        <p className="text-xs font-mono text-zinc-500 mt-0.5">
                          {listing.currency}{" "}
                          {(listing.price * qty).toLocaleString()}
                        </p>
                        <div className="inline-flex items-center gap-2 mt-2 border border-zinc-200 dark:border-white/[0.08] rounded-full px-2 py-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => updateQty(listing.id, -1)}
                            className="px-1 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                          >
                            −
                          </button>
                          <span className="font-mono">{qty}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(listing.id, 1)}
                            className="px-1 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromBag(listing.id)}
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {bag.length > 0 && (
              <div className="pt-4 border-t border-zinc-200 dark:border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-500">Subtotal</span>
                  <span className="font-mono font-semibold text-zinc-900 dark:text-white">
                    {bag[0].listing.currency}{" "}
                    {bag
                      .reduce((s, b) => s + b.listing.price * b.qty, 0)
                      .toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={checkingOut}
                  onClick={checkoutBag}
                  className="w-full py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {checkingOut ? "Processing…" : "Confirm Order"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Publish Listing Modal */}
      {showPublish && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowPublish(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] shadow-2xl overflow-hidden animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-white/[0.06] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                Publish to Store
              </h3>
              <button
                type="button"
                onClick={() => setShowPublish(false)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={publish} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  id="offer-title"
                  name="offer-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Product or service title"
                  className="px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF]"
                />
                <Select
                  ariaLabel="Offer category"
                  value={kind}
                  onChange={(v) => setKind(v as MarketplaceCategory)}
                  options={CATEGORIES.filter((c) => c !== "All")}
                />
              </div>
              <input
                id="offer-tagline"
                name="offer-tagline"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Short 1-line Apple-style tagline"
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF]"
              />
              <textarea
                id="offer-description"
                name="offer-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detailed description…"
                className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  id="offer-price"
                  name="offer-price"
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Price"
                  className="px-3 py-2 text-sm font-mono rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF]"
                />
                <Select
                  ariaLabel="Currency"
                  value={currency}
                  onChange={(v) => setCurrency(v as MarketplaceCurrency)}
                  options={CURRENCIES}
                />
              </div>
              {!signedIn && (
                <p className="text-xs text-zinc-500">
                  Sign in from{" "}
                  <Link href="/account" className="underline">
                    Account <ArrowUpRight className="w-3 h-3 inline" />
                  </Link>{" "}
                  to publish.
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={draftListingWithAi}
                  disabled={draftingAi || !signedIn}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-white/[0.04] cursor-pointer disabled:opacity-40"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{draftingAi ? "Drafting…" : "Draft with AI"}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPublish(false)}
                    className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] text-xs font-medium text-zinc-600 dark:text-[#8A8F98]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy || !signedIn}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D] text-xs font-semibold disabled:opacity-40"
                  >
                    {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Publish</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
