"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Baby,
  Film,
  Loader2,
  Plus,
  Radio,
  RefreshCw,
  Trash2,
  Trophy,
} from "lucide-react";
import {
  OnaStudioProject,
  StudioCategory,
  StudioStatus,
} from "@/lib/types";

const STUDIO_CATEGORIES: {
  id: "All" | StudioCategory;
  label: string;
  desc: string;
}[] = [
  { id: "All", label: "All Studios", desc: "All active productions" },
  {
    id: "Live Streaming",
    label: "Live Streaming",
    desc: "Real-time broadcasts & events",
  },
  { id: "Movies", label: "Movies", desc: "Feature films & documentaries" },
  { id: "Sports", label: "Sports", desc: "Matchday coverage & highlights" },
  { id: "Kids", label: "Kids", desc: "Family & educational series" },
];

const STATUSES: StudioStatus[] = [
  "Planning",
  "In progress",
  "Review",
  "Completed",
];

const STATUS_DOT: Record<StudioStatus, string> = {
  Planning: "bg-zinc-400",
  "In progress": "bg-amber-400",
  Review: "bg-indigo-400",
  Completed: "bg-emerald-400",
};

const CATEGORY_DOT: Record<StudioCategory, string> = {
  "Live Streaming": "bg-rose-400",
  Movies: "bg-indigo-400",
  Sports: "bg-emerald-400",
  Kids: "bg-amber-400",
};

function CategoryIcon({ category }: { category: StudioCategory }) {
  if (category === "Live Streaming") return <Radio className="w-4 h-4" />;
  if (category === "Movies") return <Film className="w-4 h-4" />;
  if (category === "Sports") return <Trophy className="w-4 h-4" />;
  return <Baby className="w-4 h-4" />;
}

export default function StudiosPage() {
  const [activeCategory, setActiveCategory] = useState<
    "All" | StudioCategory
  >("All");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [newCategory, setNewCategory] =
    useState<StudioCategory>("Live Streaming");
  const [durationOrSchedule, setDurationOrSchedule] = useState("");

  const [projects, setProjects] = useState<OnaStudioProject[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/studios");
      const data = await res.json();
      setSignedIn(Boolean(data.signedIn));
      setProjects(data.signedIn ? data.projects || [] : []);
      setNote("");
    } catch {
      setNote("Unable to load studio productions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      projects.filter(
        (p) => activeCategory === "All" || p.category === activeCategory
      ),
    [projects, activeCategory]
  );

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/studios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category: newCategory,
          durationOrSchedule: durationOrSchedule.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create project.");
      setTitle("");
      setDescription("");
      setDurationOrSchedule("");
      setProjects(data.projects || []);
    } catch (err) {
      setNote(
        err instanceof Error ? err.message : "Could not create project."
      );
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(id: string, status: StudioStatus) {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/studios", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this production? This cannot be undone.")) return;
    const res = await fetch(`/api/studios?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setProjects(data.projects || []);
    }
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-white/[0.06]">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-zinc-900 dark:text-[#EDEDEF] leading-tight">
            ONA Studios
          </h1>
          <p className="text-[13px] text-zinc-500 dark:text-[#8A8F98] mt-1">
            Four dedicated production tracks: Live Streaming, Movies, Sports,
            and Kids.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.09] bg-white dark:bg-[#121318] hover:bg-zinc-50 dark:hover:bg-[#191B22] text-xs font-medium text-zinc-800 dark:text-[#EDEDEF] transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-zinc-500 dark:text-[#8A8F98] ${
              loading ? "animate-spin" : ""
            }`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* 4 Main Studio Categories Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {(
          ["Live Streaming", "Movies", "Sports", "Kids"] as StudioCategory[]
        ).map((cat) => {
          const count = projects.filter((p) => p.category === cat).length;
          const isSelected = activeCategory === cat;
          const meta = STUDIO_CATEGORIES.find((c) => c.id === cat)!;
          return (
            <button
              key={cat}
              type="button"
              onClick={() =>
                setActiveCategory(isSelected ? "All" : cat)
              }
              className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                isSelected
                  ? "border-zinc-900 dark:border-white/30 bg-white dark:bg-[#171820] shadow-xs"
                  : "border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] hover:border-zinc-300 dark:hover:border-white/[0.14]"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#181920] flex items-center justify-center text-zinc-700 dark:text-zinc-200">
                  <CategoryIcon category={cat} />
                </div>
                <span className="text-lg font-semibold font-mono tabular-nums text-zinc-900 dark:text-[#EDEDEF]">
                  {count}
                </span>
              </div>
              <div className="mt-3">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${CATEGORY_DOT[cat]}`}
                  />
                  <span className="text-[13px] font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                    {cat}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-[#63666F] mt-0.5">
                  {meta.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STUDIO_CATEGORIES.map((c) => {
            const active = activeCategory === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveCategory(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D]"
                    : "bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.07] text-zinc-600 dark:text-[#8A8F98] hover:text-zinc-900 dark:hover:text-[#EDEDEF]"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-mono text-zinc-400 dark:text-[#63666F] tabular-nums">
          {filtered.length} production{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* 2-Column Workspace Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: New Production Form */}
        <section className="lg:col-span-5">
          <div className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 space-y-4 sticky top-20">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
                New studio production
              </p>
              <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-[#EDEDEF] mt-1">
                Launch a production
              </h2>
            </div>

            <form onSubmit={create} className="space-y-3.5">
              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Category
                </span>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as StudioCategory)
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
                >
                  <option value="Live Streaming">Live Streaming</option>
                  <option value="Movies">Movies</option>
                  <option value="Sports">Sports</option>
                  <option value="Kids">Kids</option>
                </select>
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Production title
                </span>
                <input
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekend Matchday Live"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#14161C] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Schedule or Runtime
                </span>
                <input
                  maxLength={60}
                  value={durationOrSchedule}
                  onChange={(e) => setDurationOrSchedule(e.target.value)}
                  placeholder="e.g. Live · Sat 16:00 EAT or 90 min"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#14161C] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Description
                </span>
                <textarea
                  rows={3}
                  maxLength={3000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Production notes, cast, broadcast format…"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#14161C] focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={busy || !signedIn || !title.trim()}
                className="w-full py-2 px-4 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                <span>{busy ? "Creating…" : "Create production"}</span>
              </button>
            </form>

            {!signedIn && !loading && (
              <div className="rounded-lg border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50 dark:bg-[#0B0C0F] p-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-zinc-600 dark:text-[#8A8F98]">
                  Sign in to manage productions.
                </span>
                <Link
                  href="/account"
                  className="inline-flex items-center gap-1 font-medium text-zinc-900 dark:text-[#EDEDEF] hover:underline shrink-0"
                >
                  Account <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Right: Productions List */}
        <section className="lg:col-span-7 space-y-3">
          {note && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-200">
              {note}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-28 rounded-xl border border-zinc-200/70 dark:border-white/[0.06] bg-white dark:bg-[#111216] animate-pulse"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 dark:border-white/[0.12] bg-white/50 dark:bg-[#111216]/50 p-10 text-center space-y-1.5">
              <p className="text-sm font-medium text-zinc-800 dark:text-[#EDEDEF]">
                No productions in this category
              </p>
              <p className="text-xs text-zinc-500 dark:text-[#63666F]">
                Create one using the form or switch category filter.
              </p>
            </div>
          ) : (
            filtered.map((p) => (
              <article
                key={p.id}
                className="group rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] hover:border-zinc-300 dark:hover:border-white/[0.14] dark:hover:bg-[#15161C] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 transition-all space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#181920] flex items-center justify-center text-zinc-500 dark:text-[#8A8F98] shrink-0 mt-0.5">
                      <CategoryIcon category={p.category} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            CATEGORY_DOT[p.category]
                          }`}
                        />
                        <span className="text-[11px] font-medium text-zinc-500 dark:text-[#8A8F98]">
                          {p.category}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-400 dark:text-[#52555E]">
                          · {p.durationOrSchedule}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-zinc-900 dark:text-[#EDEDEF] truncate mt-0.5">
                        {p.title}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E]">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          STATUS_DOT[p.status] || "bg-zinc-400"
                        }`}
                      />
                      <select
                        aria-label={`Status for ${p.title}`}
                        disabled={updatingId === p.id}
                        value={p.status}
                        onChange={(e) =>
                          updateStatus(p.id, e.target.value as StudioStatus)
                        }
                        className="bg-transparent text-xs font-medium text-zinc-800 dark:text-[#E4E4E7] focus:outline-none cursor-pointer disabled:opacity-50"
                      >
                        {STATUSES.map((s) => (
                          <option
                            key={s}
                            value={s}
                            className="bg-white dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF]"
                          >
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      title="Delete production"
                      aria-label={`Delete ${p.title}`}
                      className="p-1.5 rounded-md text-zinc-400 dark:text-[#52555E] group-hover:text-zinc-600 dark:group-hover:text-[#8A8F98] hover:!text-rose-600 dark:hover:!text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-[13px] text-zinc-600 dark:text-[#8A8F98] leading-relaxed">
                  {p.description || "No description added."}
                </p>
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
