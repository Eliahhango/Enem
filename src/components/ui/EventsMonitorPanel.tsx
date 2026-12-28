"use client";

import React, { useState } from "react";
import {
  Activity,
  Calendar,
  MapPin,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { EventCategory, EventStatus, OnaEvent } from "@/lib/types";

const EVENT_CATEGORIES: EventCategory[] = [
  "Broadcast",
  "Community",
  "Launch",
  "Workshop",
  "Live",
];

const EVENT_STATUSES: EventStatus[] = [
  "Scheduled",
  "Live",
  "Paused",
  "Completed",
];

const STATUS_STYLE: Record<EventStatus, string> = {
  Live: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  Scheduled: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30",
  Paused: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  Completed: "bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 border-zinc-300 dark:border-white/10",
};

interface Props {
  events: OnaEvent[];
  onEventsChange: (events: OnaEvent[]) => void;
}

export function EventsMonitorPanel({ events, onEventsChange }: Props) {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<EventCategory>("Live");
  const [scheduledFor, setScheduledFor] = useState("");
  const [locationOrStream, setLocationOrStream] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const liveCount = events.filter((e) => e.status === "Live").length;
  const totalAttendees = events.reduce((sum, e) => sum + (e.attendeesCount || 0), 0);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Event title is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          scheduledFor,
          locationOrStream,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create event.");
      } else {
        onEventsChange(data.events || []);
        setTitle("");
        setScheduledFor("");
        setLocationOrStream("");
        setDescription("");
        setShowCreate(false);
      }
    } catch {
      setError("Network error while creating event.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id: string, status: EventStatus) {
    const res = await fetch("/api/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      const data = await res.json();
      onEventsChange(data.events || []);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/events?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      onEventsChange(data.events || []);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111216] overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 dark:text-[#9498FF] flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
              Your Events &amp; Live Monitor
            </h2>
            <p className="text-xs text-zinc-500 dark:text-[#8A8F98]">
              {events.length} personal events · {liveCount} live now ·{" "}
              {totalAttendees.toLocaleString()} total attendees
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {showCreate ? "Close" : "New Event"}
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="p-5 border-b border-zinc-200/70 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-[#0B0C0F] space-y-3"
        >
          {error && (
            <p className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event title (e.g. Q1 Creator Briefing)"
              className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              placeholder="Schedule (e.g. Fri · 18:00)"
              className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={locationOrStream}
              onChange={(e) => setLocationOrStream(e.target.value)}
              placeholder="Stream / Location (e.g. ONA Studio A)"
              className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short event summary"
              className="px-3 py-2 text-xs rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Creating…" : "Create Event"}
            </button>
          </div>
        </form>
      )}

      {events.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            No events created in your account yet.
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#8A8F98]">
            Create your first event to monitor live status, schedules, and attendance independently.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-white/[0.02] transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                    {ev.title}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300">
                    {ev.category}
                  </span>
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                      STATUS_STYLE[ev.status]
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>
                {ev.description && (
                  <p className="text-xs text-zinc-500 dark:text-[#8A8F98] line-clamp-1">
                    {ev.description}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400 dark:text-[#63666F]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {ev.scheduledFor}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {ev.locationOrStream}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Users className="w-3 h-3" />
                    {ev.attendeesCount}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={ev.status}
                  onChange={(e) =>
                    handleStatusChange(ev.id, e.target.value as EventStatus)
                  }
                  aria-label={`Status for ${ev.title}`}
                  className="px-2.5 py-1 text-[11px] rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0B0C0F] text-zinc-700 dark:text-zinc-200 focus:outline-none cursor-pointer"
                >
                  {EVENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleDelete(ev.id)}
                  title="Delete event"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
