"use client";

import { useEffect, useState } from "react";
import { Clapperboard, Plus, RefreshCw, Trash2 } from "lucide-react";
import { OnaStudioProject, StudioStatus } from "@/lib/types";
import { SectionHeader, StatTile, SurfaceCard } from "@/components/ui/Card";
import { StatusPill } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const STATUSES: StudioStatus[] = [
  "Planning",
  "In progress",
  "Review",
  "Completed",
];

export default function StudiosPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projects, setProjects] = useState<OnaStudioProject[]>([]);
  const [note, setNote] = useState("Loading your projects…");
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/studios");
      const data = await res.json();
      setSignedIn(Boolean(data.signedIn));
      if (!data.signedIn) {
        setProjects([]);
        setNote(
          "Sign in from Account to create and manage your private projects."
        );
        return;
      }
      setProjects(data.projects || []);
      setNote(
        data.projects?.length
          ? ""
          : "Your workspace is ready. Create your first project."
      );
    } catch {
      setNote("Unable to load studio projects.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/studios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create project.");
      setTitle("");
      setDescription("");
      await load();
    } catch (err) {
      setNote(
        err instanceof Error ? err.message : "Could not create project."
      );
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(id: string, status: StudioStatus) {
    const res = await fetch("/api/studios", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) await load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    const res = await fetch(`/api/studios?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) await load();
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="MODULE 03 / CREATIVITY & PRODUCTION"
        title="ONA Studios"
        subtitle="A focused workspace to plan creative work, organise productions and track project progress."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <StatTile
          accent
          label="Total projects"
          value={projects.length}
          sub="Workspace"
        />
        <StatTile
          label="In progress"
          value={projects.filter((p) => p.status === "In progress").length}
          sub="Active"
        />
        <StatTile
          label="Completed"
          value={projects.filter((p) => p.status === "Completed").length}
          sub="Delivered"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5">
          <SurfaceCard className="p-5 sm:p-6 space-y-4 sticky top-20">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
                NEW WORKSPACE PROJECT
              </p>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-[#EDEDEF] mt-1">
                Start something creative.
              </h2>
            </div>

            <form onSubmit={create} className="space-y-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                  Project title
                </span>
                <input
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Product launch campaign"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                  Project description
                </span>
                <textarea
                  rows={4}
                  maxLength={3000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the goal, audience, deliverables and key dates…"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none"
                />
              </label>

              <Button
                type="submit"
                loading={busy}
                disabled={!signedIn || !title.trim()}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{busy ? "Creating…" : "Create project"}</span>
              </Button>
            </form>

            {!signedIn && (
              <p className="text-xs text-zinc-600 dark:text-[#8A8F98] bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] rounded-xl p-3">
                Sign in from Account to save projects to your workspace.
              </p>
            )}
          </SurfaceCard>
        </section>

        <section className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
              Your projects
            </h2>
            <Button type="button" variant="secondary" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>

          {projects.map((p) => (
            <SurfaceCard key={p.id} interactive className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] flex items-center justify-center text-zinc-700 dark:text-zinc-300 shrink-0">
                    <Clapperboard className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF] truncate">
                      {p.title}
                    </h3>
                    <p className="text-[11px] font-mono text-zinc-400 dark:text-[#63666F]">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusPill status={p.status} />
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => remove(p.id)}
                    title="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <p className="text-xs text-zinc-600 dark:text-[#8A8F98] leading-relaxed">
                {p.description || "No description added."}
              </p>

              <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.05] flex items-center justify-between text-xs">
                <span className="text-zinc-500 dark:text-[#8A8F98]">Update status</span>
                <select
                  value={p.status}
                  onChange={(e) =>
                    updateStatus(p.id, e.target.value as StudioStatus)
                  }
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-xs font-medium text-zinc-800 dark:text-[#EDEDEF] focus:outline-none"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </SurfaceCard>
          ))}

          {note && (
            <SurfaceCard className="p-4 text-xs text-zinc-500">
              {note}
            </SurfaceCard>
          )}
        </section>
      </div>
    </div>
  );
}
