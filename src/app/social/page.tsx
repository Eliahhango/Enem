"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Send, Users } from "lucide-react";
import { OnaPost } from "@/lib/types";
import { SectionHeader, SurfaceCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function SocialPage() {
  const [content, setContent] = useState("");
  const [posts, setPosts] = useState<OnaPost[]>([]);
  const [note, setNote] = useState("Loading community posts…");
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/social");
      const data = await res.json();
      setSignedIn(Boolean(data.signedIn));
      setPosts(data.posts || []);
      setNote(
        data.posts?.length ? "" : "No posts yet. Start the conversation."
      );
    } catch {
      setNote("Unable to load community posts.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not publish your post.");
      setContent("");
      setPosts(data.posts || []);
    } catch (err) {
      setNote(
        err instanceof Error ? err.message : "Could not publish your post."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="MODULE 02 / PEOPLE & COMMUNITY"
        title="ONA Social"
        subtitle="Share your thoughts, discover perspectives and build meaningful communities."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 space-y-5">
          <SurfaceCard className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] flex items-center justify-center text-zinc-700 dark:text-zinc-300">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  Create a post
                </p>
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98]">
                  Share something with the ONA community
                </p>
              </div>
            </div>

            <form onSubmit={publish} className="space-y-3">
              <textarea
                rows={4}
                maxLength={5000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What would you like to share today?"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:bg-white dark:focus:bg-[#1B1C24] focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-zinc-400 tabular-nums">
                  {content.length}/5000
                </span>
                <Button
                  type="submit"
                  loading={busy}
                  disabled={!content.trim()}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{busy ? "Publishing…" : "Publish post"}</span>
                </Button>
              </div>
            </form>

            {!signedIn && (
              <p className="text-xs text-zinc-600 dark:text-[#8A8F98] bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] rounded-xl p-3">
                You can browse the feed. Sign in from Account to publish posts.
              </p>
            )}
          </SurfaceCard>

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
              Community feed
            </h2>
            <Button type="button" variant="secondary" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>

          <div className="space-y-3">
            {posts.map((p) => (
              <SurfaceCard key={p.id} interactive className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#111113] dark:bg-white/[0.12] text-white flex items-center justify-center text-[10px] font-semibold">
                      {p.author[0]?.toUpperCase() || "O"}
                    </div>
                    <strong className="text-xs font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                      {p.author}
                    </strong>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400 dark:text-[#63666F]">
                    {new Date(p.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {p.content}
                </p>
              </SurfaceCard>
            ))}
            {note && (
              <SurfaceCard className="p-4 text-xs text-zinc-500 dark:text-[#8A8F98]">
                {note}
              </SurfaceCard>
            )}
          </div>
        </section>

        <aside className="lg:col-span-4">
          <SurfaceCard className="p-5 space-y-3 sticky top-20">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
              COMMUNITY GUIDELINES
            </p>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
              Make space for good conversations.
            </h3>
            <ul className="text-xs text-zinc-600 dark:text-[#8A8F98] space-y-2 list-disc pl-4 leading-relaxed">
              <li>Be respectful and constructive.</li>
              <li>Share accurate information.</li>
              <li>Protect personal and private details.</li>
              <li>Do not post harmful or unlawful content.</li>
            </ul>
            <p className="text-[11px] text-zinc-500 dark:text-[#8A8F98] bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] rounded-xl p-3 leading-relaxed">
              Community reporting and moderation tools should be enabled before
              a public launch.
            </p>
          </SurfaceCard>
        </aside>
      </div>
    </div>
  );
}
