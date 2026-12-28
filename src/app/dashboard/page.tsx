"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Cpu,
  Layers3,
  Loader2,
  RefreshCw,
  Sparkles,
  Store,
  Users,
} from "lucide-react";
import {
  OnaEvent,
  OnaListing,
  OnaStudioProject,
  OnaUser,
  ResearchNote,
  StudioStatus,
  TelegramChat,
} from "@/lib/types";
import { EventsMonitorPanel } from "@/components/ui/EventsMonitorPanel";

interface AuditStep {
  id: string;
  label: string;
  status: "pending" | "running" | "done";
  detail?: string;
}

const STUDIO_STATUSES: StudioStatus[] = [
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

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return "Just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function OverviewPage() {
  const [user, setUser] = useState<OnaUser | null>(null);
  const [events, setEvents] = useState<OnaEvent[]>([]);
  const [projects, setProjects] = useState<OnaStudioProject[]>([]);
  const [chats, setChats] = useState<TelegramChat[]>([]);
  const [listings, setListings] = useState<OnaListing[]>([]);
  const [notes, setNotes] = useState<ResearchNote[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastSynced, setLastSynced] = useState<string>("");
  const [updatingProjectId, setUpdatingProjectId] = useState<string | null>(
    null
  );

  const [auditing, setAuditing] = useState(false);
  const [auditSteps, setAuditSteps] = useState<AuditStep[]>([]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [accRes, evtRes, stuRes, socRes, mktRes, notesRes] = await Promise.all([
        fetch("/api/account"),
        fetch("/api/events"),
        fetch("/api/studios"),
        fetch("/api/social"),
        fetch("/api/marketplace"),
        fetch("/api/notes"),
      ]);

      if (!accRes.ok || !evtRes.ok || !stuRes.ok || !socRes.ok || !mktRes.ok || !notesRes.ok) {
        throw new Error("One or more workspace services failed to respond.");
      }

      const [acc, evt, stu, soc, mkt, nts] = await Promise.all([
        accRes.json(),
        evtRes.json(),
        stuRes.json(),
        socRes.json(),
        mktRes.json(),
        notesRes.json(),
      ]);

      setUser(acc.user || null);
      setEvents(evt.events || []);
      setProjects(stu.projects || []);
      setChats(soc.chats || []);
      setListings(mkt.listings || []);
      setNotes(nts.notes || []);
      setLastSynced(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load workspace overview."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleStatusChange(id: string, status: StudioStatus) {
    setUpdatingProjectId(id);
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
      setUpdatingProjectId(null);
    }
  }

  async function runInlineAgentAudit() {
    if (auditing) return;
    setAuditing(true);
    setAuditSteps([
      { id: "a1", label: "Verifying account session", status: "running" },
      { id: "a2", label: "Scanning Studios pipeline", status: "pending" },
      { id: "a3", label: "Indexing Social & Marketplace", status: "pending" },
      { id: "a4", label: "Checking Intelligence notes", status: "pending" },
    ]);

    try {
      const acc = await fetch("/api/account").then((r) => r.json());
      setAuditSteps((prev) =>
        prev.map((s) =>
          s.id === "a1"
            ? {
                ...s,
                status: "done",
                detail: acc.user?.signedIn ? "Signed in" : "Guest",
              }
            : s.id === "a2"
            ? { ...s, status: "running" }
            : s
        )
      );

      const stu = await fetch("/api/studios").then((r) => r.json());
      const stuList: OnaStudioProject[] = stu.projects || [];
      setProjects(stuList);
      setAuditSteps((prev) =>
        prev.map((s) =>
          s.id === "a2"
            ? {
                ...s,
                status: "done",
                detail: `${stuList.length} project${
                  stuList.length === 1 ? "" : "s"
                }`,
              }
            : s.id === "a3"
            ? { ...s, status: "running" }
            : s
        )
      );

      const [soc, mkt] = await Promise.all([
        fetch("/api/social").then((r) => r.json()),
        fetch("/api/marketplace").then((r) => r.json()),
      ]);
      const socList: TelegramChat[] = soc.chats || [];
      const mktList: OnaListing[] = mkt.listings || [];
      setChats(socList);
      setListings(mktList);
      setAuditSteps((prev) =>
        prev.map((s) =>
          s.id === "a3"
            ? {
                ...s,
                status: "done",
                detail: `${socList.length} chats · ${mktList.length} offers`,
              }
            : s.id === "a4"
            ? { ...s, status: "running" }
            : s
        )
      );

      const nts = await fetch("/api/notes").then((r) => r.json());
      const ntsList: ResearchNote[] = nts.notes || [];
      setNotes(ntsList);
      setAuditSteps((prev) =>
        prev.map((s) =>
          s.id === "a4"
            ? {
                ...s,
                status: "done",
                detail: `${ntsList.length} note${
                  ntsList.length === 1 ? "" : "s"
                }`,
              }
            : s
        )
      );
      setLastSynced(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } finally {
      setAuditing(false);
    }
  }

  const inProgressCount = useMemo(
    () => projects.filter((p) => p.status === "In progress").length,
    [projects]
  );

  const completedCount = useMemo(
    () => projects.filter((p) => p.status === "Completed").length,
    [projects]
  );

  const activityFeed = useMemo(() => {
    const items = [
      ...projects.map((p) => ({
        id: `act_${p.id}`,
        title: p.title,
        context: `Studios · ${p.status}`,
        createdAt: p.createdAt,
        href: "/studios",
      })),
      ...chats
        .filter((c) => c.messages.length > 0)
        .map((c) => {
          const last = c.messages[c.messages.length - 1];
          return {
            id: `act_${c.id}`,
            title: last.text.slice(0, 64) + (last.text.length > 64 ? "…" : ""),
            context: `Social · ${c.name}`,
            createdAt: last.createdAt,
            href: "/social",
          };
        }),
      ...listings.map((l) => ({
        id: `act_${l.id}`,
        title: l.title,
        context: `Marketplace · ${l.currency} ${Number(
          l.price
        ).toLocaleString()}`,
        createdAt: l.createdAt,
        href: "/marketplace",
      })),
    ];

    return items
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 5);
  }, [projects, chats, listings]);

  const modules = [
    {
      name: "ONA Intelligence",
      desc: "Learning playbooks, research notes & gross-margin calculator.",
      href: "/intelligence",
      Icon: BookOpen,
      metric: `${notes.length} note${notes.length === 1 ? "" : "s"} · 5 guides`,
      accent: "bg-indigo-400",
    },
    {
      name: "ONA Studios",
      desc: "Plan creative productions and track delivery milestones.",
      href: "/studios",
      Icon: Clapperboard,
      metric: `${projects.length} project${projects.length === 1 ? "" : "s"}`,
      accent: "bg-amber-400",
    },
    {
      name: "ONA Social",
      desc: "Channels, groups, communities, and direct messaging.",
      href: "/social",
      Icon: Users,
      metric: `${chats.length} chat${chats.length === 1 ? "" : "s"}`,
      accent: "bg-zinc-400",
    },
    {
      name: "ONA Marketplace",
      desc: "Browse agricultural, digital, and creative offers.",
      href: "/marketplace",
      Icon: Store,
      metric: `${listings.length} active offer${
        listings.length === 1 ? "" : "s"
      }`,
      accent: "bg-emerald-400",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Single-Tier Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-white/[0.06]">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-zinc-900 dark:text-[#EDEDEF] leading-tight">
            Workspace overview
          </h1>
          <p className="text-[13px] text-zinc-500 dark:text-[#8A8F98] mt-1 flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span>
              {user?.signedIn
                ? `${user.displayName} (${user.email})`
                : "Guest session — sign in from Account to publish"}
              {lastSynced ? ` · Synced ${lastSynced}` : ""}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.09] bg-white dark:bg-[#121318] hover:bg-zinc-50 dark:hover:bg-[#191B22] text-xs font-medium text-zinc-800 dark:text-[#EDEDEF] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-zinc-500 dark:text-[#8A8F98] ${
                loading ? "animate-spin" : ""
              }`}
            />
            <span>Sync</span>
          </button>

          <Link
            href="/intelligence"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] text-xs font-semibold transition-colors"
          >
            <span>Open Intelligence</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-rose-800 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadOverview}
            className="px-3 py-1 rounded-lg border border-rose-300 dark:border-rose-400/30 bg-white dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-xs font-medium text-rose-700 dark:text-rose-100 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Compact Unified KPI Strip */}
      <div className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200/80 dark:divide-white/[0.06]">
          {[
            {
              label: "Studio Projects",
              value: projects.length,
              sub: `${inProgressCount} active · ${completedCount} done`,
              dot: "bg-amber-500 dark:bg-amber-400",
              href: "/studios",
            },
            {
              label: "Social Channels",
              value: chats.length,
              sub: "Groups & chats",
              dot: "bg-zinc-400",
              href: "/social",
            },
            {
              label: "Marketplace Offers",
              value: listings.length,
              sub: "Active catalogue",
              dot: "bg-emerald-500 dark:bg-emerald-400",
              href: "/marketplace",
            },
            {
              label: "Research Notes",
              value: notes.length,
              sub: "Intelligence notes",
              dot: "bg-indigo-500 dark:bg-indigo-400",
              href: "/intelligence",
            },
          ].map((metric) => (
            <Link
              key={metric.label}
              href={metric.href}
              className="group px-5 py-4 hover:bg-zinc-50/80 dark:hover:bg-white/[0.025] transition-colors flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-[#8A8F98]">
                  {metric.label}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 dark:text-[#52555E] group-hover:text-zinc-700 dark:group-hover:text-[#EDEDEF] transition-colors" />
              </div>

              <div className="flex items-baseline gap-2.5">
                {loading ? (
                  <div className="h-7 w-10 rounded bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
                ) : (
                  <span className="text-2xl font-medium font-mono tabular-nums tracking-[-0.03em] text-zinc-900 dark:text-[#EDEDEF]">
                    {metric.value}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-[#63666F] truncate">
                  <span className={`w-1.5 h-1.5 rounded-full ${metric.dot}`} />
                  {metric.sub}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Per-User Events Creation & Monitoring */}
      <EventsMonitorPanel events={events} onEventsChange={setEvents} />

      {/* Asymmetric 2:1 Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 Cols: Active Studio Pipeline + Connected Modules */}
        <div className="lg:col-span-8 space-y-5">
          {/* Active Studio Pipeline */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-white/[0.06] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[13px] font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  Active Studio Pipeline
                </h2>
                <span className="text-[11px] font-mono text-zinc-400 dark:text-[#63666F] tabular-nums">
                  {projects.length}
                </span>
              </div>
              <Link
                href="/studios"
                className="text-xs font-medium text-zinc-500 dark:text-[#8A8F98] hover:text-zinc-900 dark:hover:text-[#EDEDEF] inline-flex items-center gap-1 transition-colors"
              >
                Manage <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="p-5 space-y-2.5">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-11 rounded-lg bg-zinc-100 dark:bg-white/[0.04] animate-pulse"
                  />
                ))}
              </div>
            ) : !user?.signedIn ? (
              <div className="p-6 text-center space-y-2.5">
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98]">
                  Sign in to view and manage your private Studio projects.
                </p>
                <Link
                  href="/account"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111113] dark:bg-white/[0.08] hover:bg-zinc-800 dark:hover:bg-white/[0.14] text-white text-xs font-medium border border-transparent dark:border-white/[0.08]"
                >
                  Open Account <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : projects.length === 0 ? (
              <div className="p-6 text-center space-y-2.5">
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98]">
                  No studio projects created yet.
                </p>
                <Link
                  href="/studios"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-dashed border-zinc-300 dark:border-white/[0.14] hover:border-zinc-400 dark:hover:border-white/[0.25] text-xs font-medium text-zinc-800 dark:text-[#EDEDEF]"
                >
                  Create first project <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-white/[0.04]">
                {projects.slice(0, 4).map((p) => (
                  <div
                    key={p.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-zinc-50/80 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-7 h-7 rounded-md border border-zinc-200 dark:border-white/[0.07] bg-zinc-50 dark:bg-[#181920] flex items-center justify-center text-zinc-500 dark:text-[#8A8F98] shrink-0">
                        <Clapperboard className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-zinc-900 dark:text-[#EDEDEF] truncate">
                          {p.title}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-[#63666F] truncate">
                          {p.description || "No description"}
                        </p>
                      </div>
                    </div>

                    {/* Single Unified Status Selector (Dot + Select) */}
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] shrink-0">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          STATUS_DOT[p.status]
                        }`}
                      />
                      <select
                        aria-label={`Status for ${p.title}`}
                        disabled={updatingProjectId === p.id}
                        value={p.status}
                        onChange={(e) =>
                          handleStatusChange(
                            p.id,
                            e.target.value as StudioStatus
                          )
                        }
                        className="bg-transparent text-xs font-medium text-zinc-800 dark:text-[#E4E4E7] focus:outline-none cursor-pointer disabled:opacity-50"
                      >
                        {STUDIO_STATUSES.map((s) => (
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
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Connected Modules (Tighter 2x2 Bento) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-zinc-400 dark:text-[#52555E]">
                Connected modules
              </p>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-[#63666F]">
                <Layers3 className="w-3.5 h-3.5" />
                Unified ONA workspace
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {modules.map(({ name, desc, href, Icon, metric, accent }) => (
                <Link
                  key={href}
                  href={href}
                  className="group rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] hover:bg-zinc-50/70 dark:hover:bg-[#15161C] hover:border-zinc-300 dark:hover:border-white/[0.13] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-4 transition-all flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-md border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#181920] flex items-center justify-center text-zinc-500 dark:text-[#8A8F98] group-hover:text-zinc-900 dark:group-hover:text-[#EDEDEF] transition-colors">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <h3 className="text-[13px] font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                          {name}
                        </h3>
                      </div>
                      <span className={`w-5 h-[2px] rounded-full ${accent}`} />
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-[#8A8F98] leading-relaxed">
                      {desc}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-zinc-100 dark:border-white/[0.05] flex items-center justify-between text-[11px]">
                    <span className="font-mono text-zinc-500 dark:text-[#63666F] tabular-nums">
                      {metric}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-zinc-500 dark:text-[#8A8F98] group-hover:text-zinc-900 dark:group-hover:text-[#EDEDEF] transition-colors">
                      Open <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Workspace Agent + Live Activity */}
        <div className="lg:col-span-4 space-y-5">
          {/* Workspace Agent Telemetry Card */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-[#181920] border border-zinc-200 dark:border-white/[0.08] flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-[13px] font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                    Workspace Agent
                  </h2>
                  <p className="text-[11px] text-zinc-500 dark:text-[#63666F]">
                    On-demand module audit
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-[#8A8F98]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    auditing
                      ? "bg-indigo-500 dark:bg-indigo-400 animate-pulse"
                      : "bg-emerald-500 dark:bg-emerald-400"
                  }`}
                />
                {auditing ? "Running" : "Ready"}
              </span>
            </div>

            {auditSteps.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-[#8A8F98] leading-relaxed">
                Run an on-demand check across Account, Studios, Social,
                Marketplace, and Intelligence notes.
              </p>
            ) : (
              <div className="rounded-lg border border-zinc-200 dark:border-white/[0.06] bg-zinc-50 dark:bg-[#0B0C0F] divide-y divide-zinc-100 dark:divide-white/[0.05]">
                {auditSteps.map((s) => (
                  <div
                    key={s.id}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {s.status === "running" ? (
                        <Loader2 className="w-3 h-3 text-indigo-500 dark:text-indigo-400 animate-spin shrink-0" />
                      ) : s.status === "done" ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-500 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <span className="w-3 h-3 rounded-full border border-zinc-300 dark:border-zinc-700 shrink-0" />
                      )}
                      <span className="text-zinc-700 dark:text-[#D4D4D8] truncate">
                        {s.label}
                      </span>
                    </div>
                    {s.detail && (
                      <span className="font-mono text-[10px] text-zinc-500 dark:text-[#63666F] shrink-0">
                        {s.detail}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={runInlineAgentAudit}
              disabled={auditing}
              className="w-full py-2 px-3 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {auditing ? "Auditing workspace…" : "Run Workspace Audit"}
              </span>
            </button>
          </div>

          {/* Live Activity Feed */}
          <div className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-200/80 dark:border-white/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-[13px] font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  Live activity
                </h2>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              </div>
              <span className="text-[11px] font-mono text-zinc-400 dark:text-[#63666F] tabular-nums">
                {activityFeed.length} recent
              </span>
            </div>

            {loading ? (
              <div className="p-4 space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-10 rounded-lg bg-zinc-100 dark:bg-white/[0.04] animate-pulse"
                  />
                ))}
              </div>
            ) : activityFeed.length === 0 ? (
              <p className="p-5 text-xs text-zinc-500 dark:text-[#63666F]">
                No recent activity recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-white/[0.04]">
                {activityFeed.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="block px-5 py-3 hover:bg-zinc-50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-zinc-900 dark:text-[#EDEDEF] truncate">
                        {item.title}
                      </p>
                      <span className="text-[10px] font-mono text-zinc-400 dark:text-[#52555E] shrink-0">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 dark:text-[#63666F] mt-0.5 truncate">
                      {item.context}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
