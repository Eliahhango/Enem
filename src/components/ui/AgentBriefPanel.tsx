"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Loader2,
  Send,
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

interface ProposedAction {
  type:
    | "create_studio_project"
    | "save_research_note"
    | "create_social_post"
    | "create_marketplace_listing";
  label: string;
  payload: Record<string, unknown>;
}

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  proposedAction?: ProposedAction | null;
  executedMessage?: string;
}

export function AgentBriefPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);

  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [asking, setAsking] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = useMemo(() => {
    if (pathname === "/studios") {
      return [
        "Summarize my studio productions",
        "Create a Live Streaming event for Friday",
      ];
    }
    if (pathname === "/social") {
      return [
        "Draft a Social Feed announcement post",
        "Draft a short Reel caption for our studio",
      ];
    }
    if (pathname === "/marketplace") {
      return [
        "Draft a $49 USD digital kit for Store",
        "List my active Store offerings in USD",
      ];
    }
    return [
      "Summarize my workspace and notes",
      "Save a note: focus on USD recurring offerings",
    ];
  }, [pathname]);

  if (!open) return null;

  async function runAudit() {
    setRunning(true);
    setSnapshot(null);
    const initialSteps: AgentStep[] = [
      { id: "s1", label: "Checking Account session", status: "running" },
      { id: "s2", label: "Inspecting Studios projects", status: "pending" },
      { id: "s3", label: "Scanning Social & Store", status: "pending" },
      { id: "s4", label: "Reading Intelligence notes", status: "pending" },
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
      const chats = socRes.chats || [];
      const listings = mktRes.listings || [];
      setSteps((prev) =>
        prev.map((s) =>
          s.id === "s3"
            ? {
                ...s,
                status: "done",
                detail: `${chats.length} chats · ${listings.length} listings`,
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
        postsCount: chats.length,
        listingsCount: listings.length,
        notesCount: notes.length,
        signedIn: Boolean(accRes.user?.signedIn),
        userEmail: accRes.user?.email || "Not signed in",
      });
    } finally {
      setRunning(false);
    }
  }

  async function askAssistant(promptText: string) {
    const clean = promptText.trim();
    if (!clean || asking) return;
    const userTurn: ChatTurn = {
      id: `u_${Date.now()}`,
      role: "user",
      content: clean,
    };
    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    setInput("");
    setAsking(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          pathname,
          history: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: res.ok
            ? data.reply
            : data.error || "Assistant request failed.",
          proposedAction: res.ok ? data.proposedAction || null : null,
        },
      ]);
      setTimeout(
        () => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }),
        50
      );
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: "assistant",
          content: "Network error contacting assistant.",
        },
      ]);
    } finally {
      setAsking(false);
    }
  }

  async function applyAction(turnId: string, action: ProposedAction) {
    setApplyingId(turnId);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmAction: action }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === turnId
              ? {
                  ...m,
                  proposedAction: null,
                  executedMessage: data.message || "Applied.",
                }
              : m
          )
        );
        window.dispatchEvent(new CustomEvent("enem:workspace-updated"));
      }
    } finally {
      setApplyingId(null);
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
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                Workspace AI Assistant
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-[#8A8F98]">
                OpenRouter copilot &amp; live audit
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Quick Live Audit */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] p-3">
            <span className="text-xs text-zinc-600 dark:text-zinc-300">
              Inspect live workspace counts
            </span>
            <Button
              type="button"
              size="sm"
              loading={running}
              onClick={runAudit}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {running ? "Scanning…" : "Run Audit"}
            </Button>
          </div>

          {steps.length > 0 && (
            <div className="space-y-1.5">
              {steps.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-zinc-200 dark:border-white/[0.07] bg-zinc-50/70 dark:bg-[#17181E] text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {s.status === "done" ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : s.status === "running" ? (
                      <Loader2 className="w-3.5 h-3.5 text-zinc-500 animate-spin shrink-0" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-zinc-700 shrink-0" />
                    )}
                    <span className="text-zinc-700 dark:text-zinc-200 truncate">
                      {s.label}
                    </span>
                  </div>
                  {s.detail && (
                    <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                      {s.detail}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {snapshot && (
            <div className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50/70 dark:bg-[#17181E] p-3.5 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-zinc-500">Studios:</span>{" "}
                <strong className="font-mono">{snapshot.projectsCount}</strong>
              </div>
              <div>
                <span className="text-zinc-500">Chats:</span>{" "}
                <strong className="font-mono">{snapshot.postsCount}</strong>
              </div>
              <div>
                <span className="text-zinc-500">Store:</span>{" "}
                <strong className="font-mono">{snapshot.listingsCount}</strong>
              </div>
              <div>
                <span className="text-zinc-500">Notes:</span>{" "}
                <strong className="font-mono">{snapshot.notesCount}</strong>
              </div>
            </div>
          )}

          {/* Route-Aware Quick Prompts */}
          {messages.length === 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                Suggested for {pathname}
              </p>
              <div className="space-y-1.5">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => askAssistant(qp)}
                    className="w-full text-left px-3 py-2 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] hover:bg-zinc-100 dark:hover:bg-[#1E2028] text-xs text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* AI Chat Stream */}
          <div className="space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "bg-zinc-900 dark:bg-white text-white dark:text-[#111215] ml-8"
                    : "bg-zinc-100 dark:bg-[#17181E] text-zinc-800 dark:text-zinc-200 border border-zinc-200/80 dark:border-white/[0.06] mr-4 space-y-2.5"
                }`}
              >
                <p>{m.content}</p>

                {m.proposedAction && (
                  <button
                    type="button"
                    disabled={applyingId === m.id}
                    onClick={() => applyAction(m.id, m.proposedAction!)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-[11px] font-medium cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {applyingId === m.id
                        ? "Applying…"
                        : m.proposedAction.label}
                    </span>
                  </button>
                )}

                {m.executedMessage && (
                  <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                    ✓ {m.executedMessage}
                  </p>
                )}
              </div>
            ))}
            {asking && (
              <div className="inline-flex items-center gap-2 text-xs text-zinc-500 px-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Thinking…</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        </div>

        {/* Chat Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askAssistant(input);
          }}
          className="px-4 py-3 border-t border-zinc-200 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-[#0B0C0F] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask AI or create items in workspace…"
            className="flex-1 px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181E] text-zinc-900 dark:text-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={asking || !input.trim()}
            className="p-2 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] disabled:opacity-40 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
          <Link
            href="/account"
            onClick={onClose}
            title="Account"
            className="p-2 rounded-lg border border-zinc-200 dark:border-white/[0.08] text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </form>
      </div>
    </div>
  );
}
