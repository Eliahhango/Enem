"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "./Button";

interface AgentStep {
  id: string;
  label: string;
  status: "pending" | "running" | "done";
  detail?: string;
}

interface WorkspaceSnapshot {
  projectsCount: number;
  inProgressCount: number;
  postsCount: number;
  listingsCount: number;
  notesCount: number;
  signedIn: boolean;
  userEmail: string;
}

export function AgentBriefPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);

  if (!open) return null;

  async function runAudit() {
    setRunning(true);
    setSnapshot(null);
    const initialSteps: AgentStep[] = [
      { id: "s1", label: "Checking ENEM Account session", status: "running" },
      { id: "s2", label: "Inspecting ENEM Studios projects", status: "pending" },
      { id: "s3", label: "Scanning Social feed & Marketplace", status: "pending" },
      { id: "s4", label: "Reading Intelligence research notes", status: "pending" },
    ];
    setSteps(initialSteps);

    try {
      const accRes = await fetch("/api/account").then((r) => r.json());
      setSteps((prev) =>
        prev.map((s) =>
          s.id === "s1"
            ? {
                ...s,
                status: "done",
                detail: accRes.user?.signedIn
                  ? accRes.user.email
                  : "Signed out",
              }
            : s.id === "s2"
            ? { ...s, status: "running" }
            : s
        )
      );

      const stuRes = await fetch("/api/studios").then((r) => r.json());
      const projects = stuRes.projects || [];
      setSteps((prev) =>
        prev.map((s) =>
          s.id === "s2"
            ? { ...s, status: "done", detail: `${projects.length} projects` }
            : s.id === "s3"
            ? { ...s, status: "running" }
            : s
        )
      );

      const [socRes, mktRes] = await Promise.all([
        fetch("/api/social").then((r) => r.json()),
        fetch("/api/marketplace").then((r) => r.json()),
      ]);
      const posts = socRes.chats || [];
      const listings = mktRes.listings || [];
      setSteps((prev) =>
        prev.map((s) =>
          s.id === "s3"
            ? {
                ...s,
                status: "done",
                detail: `${posts.length} posts • ${listings.length} listings`,
              }
            : s.id === "s4"
            ? { ...s, status: "running" }
            : s
        )
      );

      const notesRes = await fetch("/api/notes").then((r) => r.json());
      const notes = notesRes.notes || [];
      setSteps((prev) =>
        prev.map((s) =>
          s.id === "s4"
            ? { ...s, status: "done", detail: `${notes.length} saved notes` }
            : s
        )
      );

      setSnapshot({
        projectsCount: projects.length,
        inProgressCount: projects.filter(
          (p: { status: string }) => p.status === "In progress"
        ).length,
        postsCount: posts.length,
        listingsCount: listings.length,
        notesCount: notes.length,
        signedIn: Boolean(accRes.user?.signedIn),
        userEmail: accRes.user?.email || "Not signed in",
      });
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex justify-end">
      <div className="w-full max-w-md bg-white dark:bg-[#111216] h-full border-l border-zinc-200 dark:border-white/[0.08] shadow-2xl flex flex-col animate-enter">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-white/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#111113] dark:bg-white/[0.08] text-white flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                ENEM Workspace Agent
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-[#8A8F98]">
                Live telemetry across your 4 modules
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="rounded-xl border border-indigo-200/60 dark:border-indigo-500/25 bg-[#EFEAFB]/55 dark:bg-indigo-500/10 p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" /> Autonomous Workspace Audit
            </div>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              Run an agent pass across Account, Studios, Social, Marketplace,
              and Intelligence notes to inspect live workspace state.
            </p>
            <Button onClick={runAudit} loading={running} size="sm">
              {running ? "Inspecting modules..." : "Run Workspace Audit"}
            </Button>
          </div>

          {steps.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
                EXECUTION TRACE
              </p>
              <div className="rounded-xl border border-zinc-200 dark:border-white/[0.06] dark:bg-[#0B0C0F] divide-y divide-zinc-100 dark:divide-white/[0.05]">
                {steps.map((step) => (
                  <div
                    key={step.id}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {step.status === "running" ? (
                        <Loader2 className="w-3.5 h-3.5 text-indigo-500 animate-spin shrink-0" />
                      ) : step.status === "done" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-zinc-700 shrink-0" />
                      )}
                      <span className="text-zinc-800 dark:text-zinc-200 font-medium truncate">
                        {step.label}
                      </span>
                    </div>
                    {step.detail && (
                      <span className="text-[11px] font-mono text-zinc-500 dark:text-[#63666F] shrink-0">
                        {step.detail}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {snapshot && (
            <div className="space-y-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
                RECOMMENDED NEXT ACTIONS
              </p>
              <div className="space-y-2">
                {!snapshot.signedIn && (
                  <Link
                    href="/account"
                    onClick={onClose}
                    className="flex items-center justify-between p-3 rounded-xl border border-amber-200 dark:border-amber-500/25 bg-amber-50/70 dark:bg-amber-500/10 text-xs font-medium text-amber-900 dark:text-amber-200"
                  >
                    <span>Sign in to unlock Social &amp; Studios publishing</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                <Link
                  href="/studios"
                  onClick={onClose}
                  className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-white/[0.08] hover:border-zinc-300 dark:hover:border-white/[0.15] text-xs font-medium text-zinc-800 dark:text-zinc-200"
                >
                  <span>
                    Review {snapshot.inProgressCount} in-progress Studio
                    project(s)
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                </Link>
                <Link
                  href="/intelligence"
                  onClick={onClose}
                  className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-white/[0.08] hover:border-zinc-300 dark:hover:border-white/[0.15] text-xs font-medium text-zinc-800 dark:text-zinc-200"
                >
                  <span>
                    Open Agripreneur Calculator &amp; {snapshot.notesCount} note(s)
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
