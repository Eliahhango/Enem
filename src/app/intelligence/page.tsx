"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Briefcase,
  Calculator,
  Check,
  ClipboardList,
  FlaskConical,
  Search,
  Sparkles,
  Sprout,
  Trash2,
} from "lucide-react";
import { ResearchNote } from "@/lib/types";

const RESOURCES = [
  {
    category: "Learning",
    title: "Build a learning plan",
    desc: "Break a new subject into weekly goals, learning activities and milestones.",
    steps: [
      "Define the skill or subject you want to learn.",
      "Set a realistic weekly study schedule.",
      "Choose reliable books, courses and practical exercises.",
      "Review your progress every week and adjust your plan.",
    ],
  },
  {
    category: "Research",
    title: "Structure a research project",
    desc: "Move from a clear problem to evidence, findings and recommendations.",
    steps: [
      "Write the problem and explain who is affected.",
      "Set specific objectives and research questions.",
      "Identify reliable primary and secondary sources.",
      "Record findings, limitations and practical recommendations.",
    ],
  },
  {
    category: "Business",
    title: "Validate a business idea",
    desc: "Test customer need, costs, pricing and delivery before investing heavily.",
    steps: [
      "Describe the customer and the problem being solved.",
      "Interview potential customers and record evidence.",
      "Estimate start-up costs and monthly operating costs.",
      "Run a small pilot and measure repeat demand.",
    ],
  },
  {
    category: "Agripreneurship",
    title: "Start an agribusiness",
    desc: "Plan a farm enterprise from production decisions to customers and growth.",
    steps: [
      "Choose a crop or livestock enterprise based on local demand and suitability.",
      "Assess land, water, climate, inputs, skills and production risks.",
      "Prepare a seasonal production calendar and input budget.",
      "Identify buyers, transport, storage and a realistic selling price.",
      "Track yield, costs, losses and gross margin after each cycle.",
    ],
  },
  {
    category: "Agripreneurship",
    title: "Plan farm operations",
    desc: "Create a practical checklist for a production cycle.",
    steps: [
      "Prepare land, housing or production facilities.",
      "Source quality seed, stock, feed and other inputs.",
      "Schedule planting, feeding, health checks and maintenance.",
      "Record labour, input use, output, sales and losses.",
      "Review performance and plan the next cycle.",
    ],
  },
];

const CATEGORIES = [
  "All",
  "Learning",
  "Research",
  "Business",
  "Agripreneurship",
] as const;

function CategoryIcon({ category }: { category: string }) {
  if (category === "Learning") return <BookOpen className="w-3.5 h-3.5" />;
  if (category === "Research") return <FlaskConical className="w-3.5 h-3.5" />;
  if (category === "Business") return <Briefcase className="w-3.5 h-3.5" />;
  return <Sprout className="w-3.5 h-3.5" />;
}

export default function IntelligencePage() {
  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(0);

  const [area, setArea] = useState("1");
  const [yieldKg, setYieldKg] = useState("1000");
  const [price, setPrice] = useState("2.50");
  const [cost, setCost] = useState("1200");

  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<ResearchNote[]>([]);
  const [savingNote, setSavingNote] = useState(false);
  const [copiedGuide, setCopiedGuide] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [analyzingAi, setAnalyzingAi] = useState(false);

  const loadNotes = useCallback(() => {
    fetch("/api/notes")
      .then((r) => r.json())
      .then((d) => setSaved(d.notes || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadNotes();
    window.addEventListener("enem:workspace-updated", loadNotes);
    return () => window.removeEventListener("enem:workspace-updated", loadNotes);
  }, [loadNotes]);

  async function analyzeMarginWithAi() {
    if (analyzingAi) return;
    setAnalyzingAi(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "draft",
          target: "intelligence",
          input: {
            yieldKg: numericYield,
            price: numericPrice,
            cost: numericCost,
            area: numericArea,
            margin,
            marginPct: marginPct.toFixed(1),
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.draft?.analysis) {
        setAiAnalysis(data.draft.analysis);
      }
    } finally {
      setAnalyzingAi(false);
    }
  }

  const filtered = useMemo(
    () =>
      RESOURCES.map((r, i) => ({ ...r, index: i })).filter(
        (r) =>
          (tab === "All" || r.category === tab) &&
          `${r.title} ${r.desc}`.toLowerCase().includes(search.toLowerCase())
      ),
    [tab, search]
  );

  const active = RESOURCES[selected] || RESOURCES[0];
  const numericYield = Number(yieldKg) || 0;
  const numericPrice = Number(price) || 0;
  const numericCost = Number(cost) || 0;
  const numericArea = Number(area) || 0;

  const revenue = numericYield * numericPrice;
  const margin = revenue - numericCost;
  const marginPct = revenue > 0 ? (margin / revenue) * 100 : 0;
  const revPerAcre = numericArea > 0 ? revenue / numericArea : 0;

  async function saveNote() {
    if (!note.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: note.trim() }),
      });
      const data = await res.json();
      if (data.notes) {
        setSaved(data.notes);
        setNote("");
      }
    } finally {
      setSavingNote(false);
    }
  }

  async function removeNote(noteId: string) {
    const res = await fetch(
      `/api/notes?noteId=${encodeURIComponent(noteId)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (data.notes) setSaved(data.notes);
  }

  async function saveGuideToNotes() {
    if (savingNote) return;
    setSavingNote(true);
    try {
      const summary = `[${active.category}] ${active.title}\n${active.steps
        .map((s, i) => `${i + 1}. ${s}`)
        .join("\n")}`;
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: summary }),
      });
      const data = await res.json();
      if (data.notes) {
        setSaved(data.notes);
        setCopiedGuide(true);
        setTimeout(() => setCopiedGuide(false), 2000);
      }
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-zinc-200/80 dark:border-white/[0.07]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14151B] text-[11px] font-medium text-zinc-600 dark:text-[#9CA3AF]">
            <Sparkles className="w-3 h-3 text-indigo-500 dark:text-indigo-400" />
            <span>AI Research &amp; Planning Workspace</span>
          </div>
          <h1 className="text-[30px] font-semibold tracking-[-0.03em] text-zinc-900 dark:text-[#F4F4F5] leading-tight">
            Intelligence
          </h1>
          <p className="text-[13px] text-zinc-500 dark:text-[#8A8F98] max-w-2xl">
            Structured playbooks, USD gross-margin modeling, and persistent workspace research notes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-xs font-medium text-zinc-600 dark:text-[#A1A1AA]">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400" />
            <span>{RESOURCES.length} playbooks</span>
          </span>
        </div>
      </div>

      {/* Unified 3-Column Strip (Lore AI / Overview style) */}
      <div className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200/80 dark:divide-white/[0.06]">
          <div className="px-5 py-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-[#8A8F98]">
                Learning Resources
              </span>
              <BookOpen className="w-3.5 h-3.5 text-zinc-400 dark:text-[#52555E]" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-medium font-mono tabular-nums tracking-[-0.03em] text-zinc-900 dark:text-[#EDEDEF]">
                {RESOURCES.length}
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-[#63666F]">
                4 categories
              </span>
            </div>
          </div>

          <div className="px-5 py-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-[#8A8F98]">
                Agripreneur Calculator
              </span>
              <Calculator className="w-3.5 h-3.5 text-zinc-400 dark:text-[#52555E]" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-medium font-mono tabular-nums tracking-[-0.03em] text-zinc-900 dark:text-[#EDEDEF]">
                ${margin.toLocaleString("en-US")}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-[#63666F]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    margin >= 0 ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
                Est. margin
              </span>
            </div>
          </div>

          <div className="px-5 py-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-[#8A8F98]">
                Research Notes
              </span>
              <ClipboardList className="w-3.5 h-3.5 text-zinc-400 dark:text-[#52555E]" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-medium font-mono tabular-nums tracking-[-0.03em] text-zinc-900 dark:text-[#EDEDEF]">
                {saved.length}
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-[#63666F]">
                Saved to workspace
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Explore Knowledge (Lore AI / Knowledge Base Split-Pane) */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-zinc-400 dark:text-[#52555E]">
            Explore knowledge
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-zinc-400 dark:text-[#52555E] absolute left-3 top-2.5" />
              <input
                id="intelligence-search"
                name="intelligence-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search playbooks…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none focus:border-zinc-400 dark:focus:border-white/[0.2]"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((c) => {
                const isActive = tab === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTab(c)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D]"
                        : "bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.07] text-zinc-600 dark:text-[#8A8F98] hover:text-zinc-900 dark:hover:text-[#EDEDEF]"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Resource Library */}
          <div className="lg:col-span-5 rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-200/80 dark:border-white/[0.06] flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-400 dark:text-[#63666F]">
                Resource library
              </span>
              <span className="text-[11px] font-mono text-zinc-400 dark:text-[#63666F] tabular-nums">
                {filtered.length}
              </span>
            </div>

            <div className="p-2.5 space-y-1.5">
              {filtered.length === 0 ? (
                <p className="p-6 text-xs text-zinc-500 dark:text-[#63666F]">
                  No resources match your search.
                </p>
              ) : (
                filtered.map((r) => {
                  const isSelected = selected === r.index;
                  return (
                    <button
                      key={r.index}
                      type="button"
                      onClick={() => setSelected(r.index)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl border flex items-start gap-3 transition-all cursor-pointer ${
                        isSelected
                          ? "bg-zinc-100/90 dark:bg-[#191B22] border-zinc-300/90 dark:border-white/[0.14] shadow-xs"
                          : "border-transparent hover:bg-zinc-50 dark:hover:bg-white/[0.03] hover:border-zinc-200/70 dark:hover:border-white/[0.06]"
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          isSelected
                            ? "border-zinc-300 dark:border-white/[0.16] bg-white dark:bg-[#23252E] text-zinc-900 dark:text-white"
                            : "border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#181920] text-zinc-500 dark:text-[#8A8F98]"
                        }`}
                      >
                        <CategoryIcon category={r.category} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isSelected
                                  ? "bg-zinc-900 dark:bg-white"
                                  : "bg-zinc-400 dark:bg-zinc-600"
                              }`}
                            />
                            <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500 dark:text-[#8A8F98]">
                              {r.category}
                            </span>
                          </div>
                          {isSelected && (
                            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-300">
                              Active
                            </span>
                          )}
                        </div>
                        <strong className="block text-[13px] font-medium text-zinc-900 dark:text-[#EDEDEF] mt-0.5">
                          {r.title}
                        </strong>
                        <span className="block text-xs text-zinc-500 dark:text-[#63666F] mt-0.5 line-clamp-2">
                          {r.desc}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Practical Guide */}
          <div className="lg:col-span-7 rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-white/[0.06]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400" />
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-zinc-500 dark:text-[#8A8F98]">
                    {active.category} guide
                  </span>
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-[#EDEDEF] mt-1">
                  {active.title}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98] mt-1 leading-relaxed">
                  {active.desc}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md border border-zinc-200/80 dark:border-white/[0.07] bg-zinc-50 dark:bg-[#16171D] text-[11px] font-mono text-zinc-500 dark:text-[#8A8F98] tabular-nums">
                  {active.steps.length} steps
                </span>
                <button
                  type="button"
                  onClick={saveGuideToNotes}
                  disabled={savingNote}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] hover:bg-zinc-50 dark:hover:bg-[#1E2028] text-[11px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {copiedGuide ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span>Saved to notes</span>
                    </>
                  ) : (
                    <>
                      <ClipboardList className="w-3 h-3" />
                      <span>Save to notes</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <ol className="space-y-2.5">
              {active.steps.map((s, idx) => (
                <li
                  key={s}
                  className="flex items-start gap-3.5 px-4 py-3.5 rounded-xl border border-zinc-100 dark:border-white/[0.05] bg-zinc-50/70 dark:bg-[#16171D] text-[13px] text-zinc-700 dark:text-[#D4D4D8] hover:border-zinc-200 dark:hover:border-white/[0.1] transition-colors"
                >
                  <span className="w-6 h-6 rounded-md bg-white dark:bg-[#1F212A] border border-zinc-200/80 dark:border-white/[0.08] flex items-center justify-center font-mono text-[11px] font-semibold text-zinc-500 dark:text-[#9CA3AF] tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="leading-relaxed pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Section 2: Agripreneur Gross-Margin Calculator (AI CFO Platform inspired) */}
      <div className="space-y-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-zinc-400 dark:text-[#52555E]">
          Agripreneur gross-margin calculator
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Inputs */}
          <div className="lg:col-span-6 rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 space-y-4">
            <p className="text-xs text-zinc-500 dark:text-[#8A8F98] leading-relaxed">
              Estimate one production cycle. This is a planning estimate, not a
              guaranteed profit forecast.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Farm area
                </span>
                <div className="relative">
                  <input
                    id="calc-area"
                    name="calc-area"
                    type="number"
                    min="0"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full pl-3 pr-14 py-2 text-sm font-mono tabular-nums rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none focus:border-zinc-400 dark:focus:border-white/[0.2]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-zinc-400 dark:text-[#52555E]">
                    acres
                  </span>
                </div>
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Expected harvest
                </span>
                <div className="relative">
                  <input
                    id="calc-yield"
                    name="calc-yield"
                    type="number"
                    min="0"
                    value={yieldKg}
                    onChange={(e) => setYieldKg(e.target.value)}
                    className="w-full pl-3 pr-10 py-2 text-sm font-mono tabular-nums rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none focus:border-zinc-400 dark:focus:border-white/[0.2]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-zinc-400 dark:text-[#52555E]">
                    kg
                  </span>
                </div>
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Selling price per kg
                </span>
                <div className="relative">
                  <input
                    id="calc-price"
                    name="calc-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full pl-3 pr-12 py-2 text-sm font-mono tabular-nums rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none focus:border-zinc-400 dark:focus:border-white/[0.2]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-zinc-400 dark:text-[#52555E]">
                    USD
                  </span>
                </div>
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Total production cost
                </span>
                <div className="relative">
                  <input
                    id="calc-cost"
                    name="calc-cost"
                    type="number"
                    min="0"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="w-full pl-3 pr-12 py-2 text-sm font-mono tabular-nums rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none focus:border-zinc-400 dark:focus:border-white/[0.2]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-zinc-400 dark:text-[#52555E]">
                    USD
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Results + fx Formula */}
          <div className="lg:col-span-6 rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-zinc-500 dark:text-[#8A8F98]">
                    Gross margin estimate
                  </p>
                  <p className="text-2xl font-semibold font-mono tabular-nums tracking-[-0.03em] text-zinc-900 dark:text-[#EDEDEF] mt-0.5">
                    ${margin.toLocaleString("en-US")}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium ${
                    margin >= 0
                      ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/20"
                      : "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-500/20"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      margin >= 0 ? "bg-emerald-400" : "bg-rose-400"
                    }`}
                  />
                  {marginPct.toFixed(1)}% margin
                </span>
              </div>

              {/* fx Formula breakdown */}
              <div className="rounded-lg border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50 dark:bg-[#0B0C0F] px-3.5 py-2.5 text-[11px] font-mono text-zinc-600 dark:text-[#8A8F98] overflow-x-auto">
                <span className="text-zinc-400 dark:text-[#52555E] mr-2">
                  fx
                </span>
                ({numericYield.toLocaleString("en-US")} kg × $
                {numericPrice.toLocaleString("en-US")}) − $
                {numericCost.toLocaleString("en-US")} ={" "}
                <span
                  className={
                    margin >= 0
                      ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                      : "text-rose-600 dark:text-rose-400 font-semibold"
                  }
                >
                  ${margin.toLocaleString("en-US")}
                </span>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-white/[0.05] text-xs">
                <div className="py-2 flex justify-between">
                  <span className="text-zinc-500 dark:text-[#8A8F98]">
                    Estimated sales revenue
                  </span>
                  <strong className="font-mono tabular-nums text-zinc-900 dark:text-[#EDEDEF]">
                    ${revenue.toLocaleString("en-US")}
                  </strong>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-zinc-500 dark:text-[#8A8F98]">
                    Production costs
                  </span>
                  <strong className="font-mono tabular-nums text-zinc-900 dark:text-[#EDEDEF]">
                    ${numericCost.toLocaleString("en-US")}
                  </strong>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-zinc-500 dark:text-[#8A8F98]">
                    Revenue per acre
                  </span>
                  <strong className="font-mono tabular-nums text-zinc-900 dark:text-[#EDEDEF]">
                    $
                    {revPerAcre.toLocaleString("en-US", {
                      maximumFractionDigits: 2,
                    })}
                  </strong>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-zinc-500 dark:text-[#63666F] leading-relaxed">
                  Excludes unlisted costs, financing, tax, and other overheads.
                </p>
                <button
                  type="button"
                  onClick={analyzeMarginWithAi}
                  disabled={analyzingAi}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1E2028] shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                  <span>{analyzingAi ? "Analyzing…" : "Analyze with AI"}</span>
                </button>
              </div>
              {aiAnalysis && (
                <div className="rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] p-3 text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed">
                  {aiAnalysis}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: My Research Notes */}
      <div className="space-y-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-zinc-400 dark:text-[#52555E]">
          My research notes
        </p>

        <div className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 space-y-4">
          <div className="space-y-2.5">
            <textarea
              id="research-note-input"
              name="research-note-input"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Capture an idea, research note or next action…"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none focus:border-zinc-400 dark:focus:border-white/[0.2]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={saveNote}
                disabled={savingNote || !note.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>{savingNote ? "Saving…" : "Save note"}</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
            {saved.length === 0 ? (
              <p className="text-xs text-zinc-400 dark:text-[#63666F] pt-1">
                No saved notes yet.
              </p>
            ) : (
              saved.map((s) => (
                <div
                  key={s.id}
                  className="group py-3 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-zinc-700 dark:text-[#D4D4D8] whitespace-pre-wrap leading-relaxed">
                      {s.text}
                    </p>
                    <p className="text-[10px] font-mono text-zinc-400 dark:text-[#52555E]">
                      {new Date(s.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeNote(s.id)}
                    className="opacity-60 group-hover:opacity-100 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-white/[0.08] hover:border-rose-300 dark:hover:border-rose-500/30 hover:text-rose-600 dark:hover:text-rose-400 text-zinc-500 dark:text-[#8A8F98] transition-all shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
