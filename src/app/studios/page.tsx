"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Select } from "@/components/ui/Select";
import { StudioTmdbCatalog } from "@/components/StudioTmdbCatalog";
import {
  Baby,
  Film,
  Info,
  Loader2,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import {
  EnemStudioProject,
  StudioCategory,
  StudioStatus,
} from "@/lib/types";

const STUDIO_CATEGORIES: {
  id: "All" | StudioCategory;
  label: string;
}[] = [
  { id: "All", label: "All Studios" },
  { id: "Live Streaming", label: "Live Streaming" },
  { id: "Movies", label: "Movies" },
  { id: "Sports", label: "Sports" },
  { id: "Kids", label: "Kids" },
];

const ORDERED_CATEGORIES: StudioCategory[] = [
  "Live Streaming",
  "Movies",
  "Sports",
  "Kids",
];

const STATUSES: StudioStatus[] = [
  "Planning",
  "In progress",
  "Review",
  "Completed",
];

const CATEGORY_GRADIENT: Record<StudioCategory, string> = {
  "Live Streaming": "from-[#2a0a0d] via-[#18181b] to-[#111215]",
  Movies: "from-[#18181b] via-[#111215] to-[#09090b]",
  Sports: "from-[#092118] via-[#141519] to-[#111215]",
  Kids: "from-[#241b09] via-[#141519] to-[#111215]",
};

function CategoryIcon({ category }: { category: StudioCategory }) {
  if (category === "Live Streaming") return <Radio className="w-4 h-4" />;
  if (category === "Movies") return <Film className="w-4 h-4" />;
  if (category === "Sports") return <Trophy className="w-4 h-4" />;
  return <Baby className="w-4 h-4" />;
}

export default function StudiosPage() {
  const [activeCategory, setActiveCategory] = useState<"All" | StudioCategory>(
    "All"
  );
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [newCategory, setNewCategory] =
    useState<StudioCategory>("Live Streaming");
  const [durationOrSchedule, setDurationOrSchedule] = useState("");

  const [projects, setProjects] = useState<EnemStudioProject[]>([]);
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);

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
    const onUpdate = () => load();
    window.addEventListener("enem:workspace-updated", onUpdate);
    return () => window.removeEventListener("enem:workspace-updated", onUpdate);
  }, [load]);

  async function draftWithAi() {
    if (draftingAi) return;
    setDraftingAi(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "draft",
          target: "studio",
          input: { title: title || "New Studio Production", category: newCategory },
        }),
      });
      const data = await res.json();
      if (res.ok && data.draft) {
        if (data.draft.description) setDescription(data.draft.description);
        if (data.draft.durationOrSchedule) {
          setDurationOrSchedule(data.draft.durationOrSchedule);
        }
      }
    } finally {
      setDraftingAi(false);
    }
  }

  const filtered = useMemo(
    () =>
      projects.filter(
        (p) => activeCategory === "All" || p.category === activeCategory
      ),
    [projects, activeCategory]
  );

  const heroProject = useMemo(
    () =>
      filtered.find((p) => p.id === selectedHeroId) ||
      filtered[0] ||
      projects[0] ||
      null,
    [filtered, projects, selectedHeroId]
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
      setShowCreate(false);
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not create project.");
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(id: string, status: StudioStatus) {
    setUpdatingId(id);
    setNote("");
    try {
      const res = await fetch("/api/studios", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update status.");
      setProjects(data.projects || []);
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function remove(id: string) {
    setNote("");
    const res = await fetch(`/api/studios?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok) setProjects(data.projects || []);
  }

  const visibleCategories =
    activeCategory === "All" ? ORDERED_CATEGORIES : [activeCategory];

  return (
    <div className="space-y-7">
      {/* Top Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-white/[0.07]">
        <div className="flex items-center gap-3.5">
          <div className="w-1.5 h-8 rounded-full bg-[#E50914]" />
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-zinc-900 dark:text-white leading-tight">
              Studios
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Live Streaming · Movies · Sports · Kids
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-[#1E2028] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            disabled={!signedIn}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#E50914] hover:bg-[#c80812] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Production</span>
          </button>
        </div>
      </div>

      {/* Netflix-Style Featured Hero Billboard (shown for custom projects or non-Movies tabs) */}
      {heroProject ? (
        <section
          className={`relative rounded-2xl overflow-hidden border border-zinc-200 dark:border-white/[0.08] bg-gradient-to-br ${
            CATEGORY_GRADIENT[heroProject.category]
          } text-white p-7 sm:p-10 min-h-[280px] flex flex-col justify-end shadow-sm`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15"
          />
          <div className="relative max-w-2xl space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.12em]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#E50914] text-white font-semibold">
                <CategoryIcon category={heroProject.category} />
                <span>{heroProject.category}</span>
              </span>
              {heroProject.durationOrSchedule && (
                <span className="px-2 py-0.5 rounded bg-white/10 text-zinc-200">
                  {heroProject.durationOrSchedule}
                </span>
              )}
              <span className="text-zinc-300">· {heroProject.status}</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              {heroProject.title}
            </h2>

            {heroProject.description && (
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed line-clamp-2 max-w-xl">
                {heroProject.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => updateStatus(heroProject.id, "In progress")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors cursor-pointer shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {heroProject.status === "In progress"
                    ? "Now Playing / Live"
                    : "Start Production"}
                </span>
              </button>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white/15 backdrop-blur-sm text-white text-xs font-medium border border-white/10">
                <Info className="w-3.5 h-3.5" />
                <span>{heroProject.status}</span>
              </span>
            </div>
          </div>
        </section>
      ) : activeCategory !== "All" && activeCategory !== "Movies" ? (
        <section className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-gradient-to-br from-[#1b1012] via-[#141519] to-[#0b0c0f] text-white p-8 sm:p-10 space-y-3">
          <span className="inline-block px-2.5 py-0.5 rounded bg-[#E50914] text-[10px] font-mono uppercase tracking-wider font-semibold">
            Studios
          </span>
          <h2 className="text-2xl font-bold tracking-tight">
            Launch your first {activeCategory} production
          </h2>
          <p className="text-xs text-zinc-300 max-w-xl leading-relaxed">
            Organize broadcasts, films, matchday highlights, and family series in Netflix-style category rows.
          </p>
        </section>
      ) : null}

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {STUDIO_CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          const count =
            cat.id === "All"
              ? projects.length
              : projects.filter((p) => p.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-zinc-900 dark:bg-white text-white dark:text-[#111215]"
                  : "border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {cat.id === "Movies"
                ? count > 0
                  ? `${cat.label} (${count} + TMDB)`
                  : `${cat.label} (TMDB)`
                : `${cat.label} (${count})`}
            </button>
          );
        })}
      </div>

      {/* Collapsible Create Production Form */}
      {showCreate && (
        <div className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-white">
              Create Studio Production
            </h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!signedIn ? (
            <p className="text-xs text-zinc-500">
              Sign in from{" "}
              <Link href="/account" className="underline">
                Account
              </Link>{" "}
              to create productions.
            </p>
          ) : (
            <form onSubmit={create} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  id="studio-title"
                  name="studio-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Production title"
                  className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
                />
                <Select
                  size="sm"
                  ariaLabel="Studio category"
                  value={newCategory}
                  onChange={(v) => setNewCategory(v as StudioCategory)}
                  options={["Live Streaming", "Movies", "Sports", "Kids"]}
                />
                <input
                  id="studio-schedule"
                  name="studio-schedule"
                  value={durationOrSchedule}
                  onChange={(e) => setDurationOrSchedule(e.target.value)}
                  placeholder="Schedule / Runtime (e.g. 1h 40m · 4K)"
                  className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
                />
              </div>
              <textarea
                id="studio-description"
                name="studio-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Production synopsis or broadcast notes…"
                className="w-full px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white"
              />
              {note && <p className="text-xs text-rose-500">{note}</p>}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={draftWithAi}
                  disabled={draftingAi}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-zinc-50 dark:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1E2028] cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{draftingAi ? "Drafting…" : "Draft with AI"}</span>
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#c80812] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {busy ? "Creating…" : "Add to Studio"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Netflix Horizontal Swimlanes per Category */}
      {loading ? (
        <div className="flex items-center gap-2 text-xs text-zinc-500 py-8">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading studio catalog…</span>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleCategories.map((cat) => {
            const rowItems = filtered.filter((p) => p.category === cat);
            if (rowItems.length === 0 && activeCategory === "All" && cat !== "Movies") {
              return null;
            }

            return (
              <section key={cat} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                    <CategoryIcon category={cat} />
                    <span>{cat}</span>
                    {cat === "Movies" ? (
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#E50914]/15 text-[#E50914]">
                        TMDB Live
                      </span>
                    ) : (
                      <span className="text-xs font-mono text-zinc-400">
                        ({rowItems.length})
                      </span>
                    )}
                  </h3>
                </div>

                {cat === "Movies" && <StudioTmdbCatalog />}

                {rowItems.length === 0 && cat !== "Movies" ? (
                  <div className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] p-6 text-xs text-zinc-500">
                    No productions in {cat} yet.
                  </div>
                ) : rowItems.length > 0 ? (
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {rowItems.map((p) => (
                      <div
                        key={p.id}
                        className="group/card w-[290px] sm:w-[320px] shrink-0 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#141519] overflow-hidden hover:border-zinc-400 dark:hover:border-white/25 hover:shadow-md transition-all"
                      >
                        {/* 16:9 Poster Thumbnail */}
                        <button
                          type="button"
                          onClick={() => setSelectedHeroId(p.id)}
                          className={`w-full aspect-video relative p-4 flex flex-col justify-between text-left bg-gradient-to-br ${
                            CATEGORY_GRADIENT[p.category]
                          } text-white cursor-pointer`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-black/55 backdrop-blur-xs">
                              {p.durationOrSchedule}
                            </span>
                            {p.status === "In progress" && (
                              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#E50914] text-white font-semibold">
                                Live
                              </span>
                            )}
                          </div>
                          <div className="flex items-end justify-between gap-2">
                            <p className="text-sm font-bold leading-snug line-clamp-2 group-hover/card:underline">
                              {p.title}
                            </p>
                            <span className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-xs flex items-center justify-center opacity-0 group-hover/card:opacity-100 transition-opacity shrink-0">
                              <Play className="w-3.5 h-3.5 fill-current text-white" />
                            </span>
                          </div>
                        </button>

                        {/* Card Controls */}
                        <div className="p-3.5 space-y-3">
                          {p.description && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                              {p.description}
                            </p>
                          )}
                          <div className="flex items-center justify-between gap-2">
                            <Select
                              size="xs"
                              ariaLabel={`Status for ${p.title}`}
                              value={p.status}
                              onChange={(v) =>
                                updateStatus(p.id, v as StudioStatus)
                              }
                              options={STATUSES}
                              className="w-32"
                            />
                            <button
                              type="button"
                              disabled={updatingId === p.id}
                              onClick={() => remove(p.id)}
                              title="Delete production"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
