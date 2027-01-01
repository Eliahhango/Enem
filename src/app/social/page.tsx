"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Select } from "@/components/ui/Select";
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  Film,
  Hash,
  Heart,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Paperclip,
  Pin,
  Plus,
  Search,
  Send,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { ChatType, EnemAttachment, SocialPost, SocialPostKind, TelegramChat } from "@/lib/types";

const CHAT_TABS: { id: "all" | ChatType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "direct", label: "Direct" },
  { id: "group", label: "Groups" },
  { id: "channel", label: "Channels" },
  { id: "community", label: "Communities" },
];

function ChatTypeIcon({ type }: { type: ChatType }) {
  if (type === "channel") return <Megaphone className="w-3.5 h-3.5" />;
  if (type === "group") return <Users className="w-3.5 h-3.5" />;
  if (type === "community") return <Hash className="w-3.5 h-3.5" />;
  return <MessageSquare className="w-3.5 h-3.5" />;
}

export default function SocialPage() {
  const [view, setView] = useState<"chats" | "feed" | "reels">("chats");
  const [chats, setChats] = useState<TelegramChat[]>([]);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>("");
  const [tab, setTab] = useState<"all" | ChatType>("all");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<EnemAttachment | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  // Feed / Reels composer & comments
  const [postCaption, setPostCaption] = useState("");
  const [postAttachment, setPostAttachment] = useState<EnemAttachment | null>(null);
  const [posting, setPosting] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Create Chat/Channel Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<ChatType>("group");
  const [newDesc, setNewDesc] = useState("");

  const bodyRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/social");
    const data = await res.json();
    const list: TelegramChat[] = data.chats || [];
    setChats(list);
    setPosts(data.posts || []);
    setSignedIn(Boolean(data.signedIn));
    setActiveChatId((prev) =>
      prev && list.some((c) => c.id === prev) ? prev : list[0]?.id || ""
    );
  }, []);

  useEffect(() => {
    load();
    const onUpdate = () => load();
    window.addEventListener("enem:workspace-updated", onUpdate);
    return () => window.removeEventListener("enem:workspace-updated", onUpdate);
  }, [load]);

  async function draftPostWithAi(kind: SocialPostKind) {
    if (draftingAi) return;
    setDraftingAi(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "draft",
          target: "social",
          input: { kind, seed: postCaption },
        }),
      });
      const data = await res.json();
      if (res.ok && data.draft?.caption) {
        setPostCaption(data.draft.caption);
      }
    } finally {
      setDraftingAi(false);
    }
  }

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) || chats[0] || null,
    [chats, activeChatId]
  );

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [activeChat?.messages.length, activeChatId]);

  const filteredChats = useMemo(
    () =>
      chats.filter(
        (c) =>
          (tab === "all" || c.type === tab) &&
          `${c.name} ${c.handle} ${c.description}`
            .toLowerCase()
            .includes(search.toLowerCase())
      ),
    [chats, tab, search]
  );

  async function selectChat(chatId: string) {
    setActiveChatId(chatId);
    setMobileOpen(true);
    const res = await fetch("/api/social", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId, action: "markRead" }),
    });
    if (res.ok) {
      const data = await res.json();
      setChats(data.chats || []);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (res.ok) setAttachment(await res.json());
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if ((!text.trim() && !attachment) || !activeChat || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId: activeChat.id,
          text: text.trim(),
          attachment,
        }),
      });
      const data = await res.json();
      if (res.ok && data.chats) {
        setChats(data.chats);
        setText("");
        setAttachment(null);
      }
    } finally {
      setSending(false);
    }
  }

  async function reactToMessage(messageId: string) {
    if (!activeChat) return;
    const res = await fetch("/api/social", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatId: activeChat.id,
        action: "react",
        messageId,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setChats(data.chats || []);
    }
  }

  async function handlePostFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (res.ok) setPostAttachment(await res.json());
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function publishPost(kind: SocialPostKind, e: React.FormEvent) {
    e.preventDefault();
    if ((!postCaption.trim() && !postAttachment) || posting) return;
    setPosting(true);
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "createPost",
          kind,
          caption: postCaption.trim(),
          attachment: postAttachment,
        }),
      });
      const data = await res.json();
      if (res.ok && data.posts) {
        setPosts(data.posts);
        setPostCaption("");
        setPostAttachment(null);
      }
    } finally {
      setPosting(false);
    }
  }

  async function likePost(postId: string) {
    const res = await fetch("/api/social", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "likePost", postId }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts || []);
    }
  }

  async function commentOnPost(postId: string, e: React.FormEvent) {
    e.preventDefault();
    const commentText = (commentInputs[postId] || "").trim();
    if (!commentText) return;
    const res = await fetch("/api/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "commentPost", postId, text: commentText }),
    });
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts || []);
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
    }
  }

  async function createChat(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await fetch("/api/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "createChat",
        name: newName.trim(),
        type: newType,
        description: newDesc.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok && data.chats) {
      setChats(data.chats);
      setActiveChatId(data.chat.id);
      setNewName("");
      setNewDesc("");
      setCreateOpen(false);
      setMobileOpen(true);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-white/[0.07]">
        <div className="space-y-1">
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-zinc-900 dark:text-[#EDEDEF] leading-tight">
            Social
          </h1>
          <p className="text-[13px] text-zinc-500 dark:text-[#8A8F98]">
            Messaging, channels, groups, posts, reels, and media sharing ·{" "}
            <span className="font-mono text-zinc-600 dark:text-zinc-300">
              {chats.length} spaces · {posts.length} posts
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-100/80 dark:bg-[#17181E] p-0.5">
            {(
              [
                { id: "chats", label: "Chats & Channels" },
                { id: "feed", label: "Feed & Posts" },
                { id: "reels", label: "Reels" },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  view === v.id
                    ? "bg-white dark:bg-[#23252E] text-zinc-900 dark:text-white shadow-xs"
                    : "text-zinc-500 dark:text-[#8A8F98] hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            disabled={!signedIn}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Channel / Group</span>
          </button>
        </div>
      </div>

      {/* Telegram-Style 2-Pane Messaging Shell */}
      {view === "chats" && (
      <div className="rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#111216] overflow-hidden flex h-[620px] shadow-xs">
        {/* Left Pane: Chats, Groups, Channels, Communities */}
        <aside
          className={`${
            mobileOpen ? "hidden md:flex" : "flex"
          } w-full md:w-80 shrink-0 border-r border-zinc-200/80 dark:border-white/[0.06] flex-col bg-zinc-50/40 dark:bg-[#111216]`}
        >
          <div className="p-3 border-b border-zinc-200/80 dark:border-white/[0.06] space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 dark:text-[#52555E] absolute left-3 top-2.5" />
              <input
                id="social-chat-search"
                name="social-chat-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search chats, channels, groups…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none focus:border-zinc-400 dark:focus:border-white/[0.2]"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {CHAT_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    tab === t.id
                      ? "bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D]"
                      : "text-zinc-500 dark:text-[#8A8F98] hover:bg-zinc-100 dark:hover:bg-white/[0.05]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-white/[0.04]">
            {filteredChats.map((c) => {
              const last = c.messages[c.messages.length - 1];
              const active = c.id === activeChat?.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectChat(c.id)}
                  className={`w-full text-left px-3.5 py-3 flex items-center gap-3 transition-colors cursor-pointer ${
                    active
                      ? "bg-zinc-100 dark:bg-white/[0.06]"
                      : "hover:bg-zinc-50 dark:hover:bg-white/[0.02]"
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-[#111113] dark:bg-[#1E2028] border border-zinc-200 dark:border-white/10 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                    {c.name[0]?.toUpperCase() || "E"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-[#EDEDEF] truncate flex items-center gap-1.5">
                        <span className="text-zinc-400 dark:text-[#63666F]">
                          <ChatTypeIcon type={c.type} />
                        </span>
                        <span className="truncate">{c.name}</span>
                      </p>
                      <span className="text-[10px] font-mono text-zinc-400 dark:text-[#52555E] shrink-0">
                        {last
                          ? new Date(last.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-[11px] text-zinc-500 dark:text-[#8A8F98] truncate">
                        {last
                          ? last.attachment
                            ? `Media: ${last.attachment.name}`
                            : last.text
                          : c.description}
                      </p>
                      {c.unread > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-mono font-semibold shrink-0">
                          {c.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Pane: Active Conversation */}
        <div
          className={`${
            mobileOpen ? "flex" : "hidden md:flex"
          } flex-1 flex-col bg-zinc-50/50 dark:bg-[#0B0C0F] min-w-0`}
        >
          {activeChat ? (
            <>
              {/* Chat Header */}
              <div className="px-4 py-3 border-b border-zinc-200/80 dark:border-white/[0.06] bg-white dark:bg-[#111216] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="md:hidden p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="w-8 h-8 rounded-full bg-[#111113] dark:bg-[#1E2028] border border-zinc-200 dark:border-white/10 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                    {activeChat.name[0]?.toUpperCase() || "E"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF] truncate">
                        {activeChat.name}
                      </p>
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-[#8A8F98]">
                        {activeChat.type}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-zinc-400 dark:text-[#63666F] truncate">
                      {activeChat.handle} ·{" "}
                      {activeChat.membersCount.toLocaleString()} members
                    </p>
                  </div>
                </div>
              </div>

              {/* Pinned Message Banner */}
              {activeChat.pinnedText && (
                <div className="px-4 py-2 border-b border-zinc-200/60 dark:border-white/[0.05] bg-white/80 dark:bg-[#14151B] flex items-center gap-2 text-[11px] text-zinc-600 dark:text-[#8A8F98]">
                  <Pin className="w-3 h-3 text-indigo-500 shrink-0" />
                  <span className="truncate">{activeChat.pinnedText}</span>
                </div>
              )}

              {/* Messages Stream */}
              <div
                ref={bodyRef}
                className="flex-1 overflow-y-auto p-4 space-y-3"
              >
                {activeChat.messages.map((m) => {
                  const isImage = m.attachment?.mimeType.startsWith("image/");
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${
                        m.isMe ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 space-y-2 ${
                          m.isMe
                            ? "bg-[#111113] dark:bg-indigo-600 text-white rounded-br-sm"
                            : "bg-white dark:bg-[#16171E] border border-zinc-200 dark:border-white/[0.07] text-zinc-800 dark:text-[#EDEDEF] rounded-bl-sm"
                        }`}
                      >
                        {!m.isMe && (
                          <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                            {m.sender}
                          </p>
                        )}
                        {m.text && (
                          <p className="text-[13px] leading-relaxed whitespace-pre-wrap">
                            {m.text}
                          </p>
                        )}
                        {m.attachment && (
                          <div className="rounded-lg border border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/25 p-2.5 space-y-2">
                            {isImage && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={`${m.attachment.url}&inline=1`}
                                alt={m.attachment.name}
                                className="max-h-56 rounded object-contain"
                              />
                            )}
                            <div className="flex items-center justify-between gap-3 text-[11px]">
                              <span className="truncate font-medium">
                                {m.attachment.name} ({m.attachment.size})
                              </span>
                              <a
                                href={m.attachment.url}
                                download={m.attachment.name}
                                className="inline-flex items-center gap-1 underline shrink-0"
                              >
                                <Download className="w-3 h-3" /> Save
                              </a>
                            </div>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-3 pt-0.5">
                          <button
                            type="button"
                            onClick={() => reactToMessage(m.id)}
                            className={`inline-flex items-center gap-1 text-[10px] font-mono cursor-pointer ${
                              m.isMe
                                ? "text-white/70 hover:text-white"
                                : "text-zinc-400 hover:text-rose-500"
                            }`}
                          >
                            <Heart className="w-3 h-3" />
                            <span>{m.reactions}</span>
                          </button>
                          <span
                            className={`text-[10px] font-mono ${
                              m.isMe ? "text-white/70" : "text-zinc-400"
                            }`}
                          >
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              <div className="p-3 border-t border-zinc-200/80 dark:border-white/[0.06] bg-white dark:bg-[#111216] space-y-2">
                {attachment && (
                  <div className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] flex items-center justify-between text-xs">
                    <span className="truncate text-zinc-700 dark:text-zinc-200">
                      {attachment.name} ({attachment.size})
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      className="text-zinc-400 hover:text-rose-500 ml-2"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {!signedIn ? (
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-[#8A8F98] px-1">
                    <span>Sign in to send messages or share media.</span>
                    <Link
                      href="/account"
                      className="inline-flex items-center gap-1 font-medium text-zinc-900 dark:text-[#EDEDEF] hover:underline"
                    >
                      Account <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  </div>
                ) : (
                  <form
                    onSubmit={sendMessage}
                    className="flex items-center gap-2"
                  >
                    <label
                      title="Share media or file"
                      className="p-2 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] hover:bg-zinc-100 dark:hover:bg-[#1E2028] text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
                    >
                      <Paperclip className="w-4 h-4" />
                      <input
                        type="file"
                        className="hidden"
                        onChange={handleFileSelect}
                      />
                    </label>
                    <input
                      id="social-message-input"
                      name="social-message-input"
                      type="text"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={
                        uploading
                          ? "Uploading media…"
                          : `Message ${activeChat.name}…`
                      }
                      className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={
                        uploading || sending || (!text.trim() && !attachment)
                      }
                      className="p-2 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] cursor-pointer disabled:opacity-40 shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-zinc-500 dark:text-[#8A8F98]">
              No conversations yet. Create a Channel, Group, or Community to begin.
            </div>
          )}
        </div>
      </div>
      )}

      {/* Feed & Posts / Reels Views */}
      {(view === "feed" || view === "reels") && (
        <div className="space-y-6">
          {/* Composer */}
          {signedIn && (
            <form
              onSubmit={(e) =>
                publishPost(view === "reels" ? "reel" : "post", e)
              }
              className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] p-5 space-y-3"
            >
              <textarea
                id="social-post-caption"
                name="social-post-caption"
                rows={2}
                value={postCaption}
                onChange={(e) => setPostCaption(e.target.value)}
                placeholder={
                  view === "reels"
                    ? "Share a short-form Reel caption & attach video/media…"
                    : "Share an update, announcement, or media post to the Feed…"
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
              />
              {postAttachment && (
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-white/[0.05] text-xs">
                  <span className="truncate">Attached: {postAttachment.name}</span>
                  <button
                    type="button"
                    onClick={() => setPostAttachment(null)}
                    className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>{uploading ? "Uploading…" : "Attach Media"}</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={handlePostFileSelect}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      draftPostWithAi(view === "reels" ? "reel" : "post")
                    }
                    disabled={draftingAi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{draftingAi ? "Drafting…" : "Draft with AI"}</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={
                    posting || uploading || (!postCaption.trim() && !postAttachment)
                  }
                  className="px-4 py-1.5 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D] text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  {posting
                    ? "Publishing…"
                    : view === "reels"
                    ? "Publish Reel"
                    : "Publish Post"}
                </button>
              </div>
            </form>
          )}

          {/* Posts / Reels Grid */}
          {(() => {
            const visiblePosts = posts.filter((p) =>
              view === "reels" ? p.kind === "reel" : true
            );
            if (visiblePosts.length === 0) {
              return (
                <div className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] p-10 text-center text-xs text-zinc-500">
                  No {view === "reels" ? "reels" : "feed posts"} yet.
                </div>
              );
            }
            return (
              <div
                className={
                  view === "reels"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                    : "space-y-4"
                }
              >
                {visiblePosts.map((post) => (
                  <article
                    key={post.id}
                    className="rounded-xl border border-zinc-200/90 dark:border-white/[0.07] bg-white dark:bg-[#111216] p-5 space-y-3.5 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#111113] dark:bg-[#1E2028] border border-zinc-200 dark:border-white/10 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                            {post.author[0]?.toUpperCase() || "E"}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                              {post.author}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-500">
                              {post.authorHandle}
                            </p>
                          </div>
                        </div>
                        {post.kind === "reel" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-white/[0.08] text-[10px] font-mono text-zinc-700 dark:text-zinc-300">
                            <Film className="w-3 h-3" /> Reel
                          </span>
                        )}
                      </div>

                      {post.attachment && (
                        <div className="rounded-lg overflow-hidden border border-zinc-200 dark:border-white/[0.08] bg-zinc-950">
                          {post.attachment.mimeType.startsWith("image/") ? (
                            <img
                              src={post.attachment.url}
                              alt={post.attachment.name}
                              className={`w-full object-cover ${
                                post.kind === "reel" ? "aspect-[9/16] max-h-80" : "max-h-80"
                              }`}
                            />
                          ) : post.attachment.mimeType.startsWith("video/") ? (
                            <video
                              src={post.attachment.url}
                              controls
                              className={`w-full ${
                                post.kind === "reel" ? "aspect-[9/16] max-h-80" : "max-h-80"
                              }`}
                            />
                          ) : (
                            <a
                              href={post.attachment.url}
                              download={post.attachment.name}
                              className="flex items-center justify-between px-3 py-2.5 text-xs text-zinc-200"
                            >
                              <span className="truncate">{post.attachment.name}</span>
                              <Download className="w-3.5 h-3.5 shrink-0" />
                            </a>
                          )}
                        </div>
                      )}

                      {post.caption && (
                        <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                          {post.caption}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
                      <div className="flex items-center gap-4 text-xs text-zinc-500">
                        <button
                          type="button"
                          onClick={() => likePost(post.id)}
                          className="inline-flex items-center gap-1.5 hover:text-rose-500 transition-colors cursor-pointer"
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>{post.likes}</span>
                        </button>
                        <span className="inline-flex items-center gap-1.5">
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{post.comments.length}</span>
                        </span>
                      </div>

                      {post.comments.length > 0 && (
                        <div className="space-y-1.5 text-xs bg-zinc-50 dark:bg-[#0B0C0F] rounded-lg p-2.5">
                          {post.comments.map((c) => (
                            <p key={c.id} className="text-zinc-600 dark:text-zinc-300">
                              <span className="font-semibold text-zinc-900 dark:text-white">
                                {c.author}:{" "}
                              </span>
                              {c.text}
                            </p>
                          ))}
                        </div>
                      )}

                      {signedIn && (
                        <form
                          onSubmit={(e) => commentOnPost(post.id, e)}
                          className="flex items-center gap-2"
                        >
                          <input
                            id={`comment-${post.id}`}
                            name={`comment-${post.id}`}
                            type="text"
                            value={commentInputs[post.id] || ""}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            placeholder="Write a comment…"
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] text-xs font-medium cursor-pointer"
                          >
                            Reply
                          </button>
                        </form>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* Create Channel / Group / Community Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] shadow-2xl overflow-hidden animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-white/[0.06] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                Create Channel, Group, or Community
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={createChat} className="p-5 space-y-3.5">
              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Type
                </span>
                <Select
                  ariaLabel="Chat type"
                  value={newType}
                  onChange={(v) => setNewType(v as ChatType)}
                  options={[
                    { value: "group", label: "Group" },
                    { value: "channel", label: "Channel" },
                    { value: "community", label: "Community" },
                    { value: "direct", label: "Direct Message" },
                  ]}
                />
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Name
                </span>
                <input
                  id="social-create-name"
                  name="social-create-name"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Sports Broadcast Team"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF]"
                />
              </label>

              <label className="block">
                <span className="block text-[11px] font-medium text-zinc-600 dark:text-[#8A8F98] mb-1.5">
                  Description
                </span>
                <textarea
                  id="social-create-desc"
                  name="social-create-desc"
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="What is this space about?"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-900 dark:text-[#EDEDEF]"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] text-xs font-medium text-zinc-600 dark:text-[#8A8F98]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D] text-xs font-semibold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
