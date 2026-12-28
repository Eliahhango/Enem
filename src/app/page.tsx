"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";

type ShowcaseKey = "events" | "studios" | "social" | "marketplace" | "intelligence";

interface ShowcaseItem {
  key: ShowcaseKey;
  title: string;
  description: string;
  headline: string;
  metrics: { label: string; value: string }[];
  highlights: string[];
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    key: "events",
    title: "Events & Live Monitor",
    description:
      "Create, schedule, and monitor your own broadcasts, launches, and workshops independently.",
    headline: "Your Events, Isolated Per Account",
    metrics: [
      { label: "Isolation", value: "Per-User" },
      { label: "Statuses", value: "4 States" },
      { label: "Sync", value: "Real-Time" },
    ],
    highlights: [
      "Independent event creation and lifecycle controls per account",
      "Track schedules, stream routes, and attendance in one monitor",
      "Protected by scrypt-hashed session authentication",
    ],
  },
  {
    key: "studios",
    title: "ONA Studios",
    description:
      "Organize productions across Live Streaming, Movies, Sports, and Kids with status tracking.",
    headline: "Production Pipeline Across 4 Formats",
    metrics: [
      { label: "Categories", value: "4" },
      { label: "Stages", value: "4" },
      { label: "Format", value: "Live & VOD" },
    ],
    highlights: [
      "Dedicated workflows for Live Streaming, Movies, Sports, and Kids",
      "Filter by category and update production stages inline",
      "Connected directly to your personal workspace",
    ],
  },
  {
    key: "social",
    title: "ONA Social",
    description:
      "Telegram-style messaging with Direct chats, Groups, Channels, Communities, and media sharing.",
    headline: "Messaging Built for Teams & Audiences",
    metrics: [
      { label: "Modes", value: "4" },
      { label: "Media", value: "Uploads" },
      { label: "Controls", value: "Pin & React" },
    ],
    highlights: [
      "Two-pane workspace with search, unread counters, and type filters",
      "Pin announcements, react to messages, and attach real files",
      "Create new Groups, Channels, or Communities instantly",
    ],
  },
  {
    key: "marketplace",
    title: "ONA Marketplace",
    description:
      "Apple-inspired product discovery with spotlight showcases, spec drawers, and Bag checkout.",
    headline: "Clean Product Discovery & Checkout",
    metrics: [
      { label: "Currencies", value: "4" },
      { label: "Checkout", value: "Bag Drawer" },
      { label: "Publishing", value: "Self-Serve" },
    ],
    highlights: [
      "Hero product spotlight and category shelf navigation",
      "Slide-over Product Detail specs and Shopping Bag checkout",
      "Publish digital, creative, tech, or education offers directly",
    ],
  },
  {
    key: "intelligence",
    title: "ONA Intelligence",
    description:
      "Capture research notes, synthesize findings, and run live workspace audits with your agent.",
    headline: "Structured Research & Agent Briefs",
    metrics: [
      { label: "Audit", value: "4-Step" },
      { label: "Notes", value: "Per-User" },
      { label: "Jump", value: "⌘K" },
    ],
    highlights: [
      "Persistent personal research notes scoped to your account",
      "Run live multi-step workspace health and module audits",
      "Keyboard-first navigation across every ONA module",
    ],
  },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeKey, setActiveKey] = useState<ShowcaseKey>("events");
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("ona_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");

    const onScroll = () => setScrolled(window.scrollY > 64);
    window.addEventListener("scroll", onScroll, { passive: true });

    fetch("/api/account")
      .then((r) => r.json())
      .then((d) => {
        if (d.user?.signedIn) {
          setSignedInUser(d.user.displayName || d.user.email);
        }
      })
      .catch(() => {});

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("ona_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  const activeShowcase =
    SHOWCASE_ITEMS.find((i) => i.key === activeKey) || SHOWCASE_ITEMS[0];

  return (
    <div className="min-h-screen bg-white dark:bg-[#121212] text-zinc-900 dark:text-white/90 transition-colors selection:bg-zinc-900 selection:text-white dark:selection:bg-white dark:selection:text-[#121212]">
      {/* Dual-State Header (Micro1-inspired floating pill on scroll) */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          scrolled ? "pt-3 px-4" : "pt-5 px-4 sm:px-8"
        }`}
      >
        <div
          className={`mx-auto transition-all duration-300 flex items-center justify-between gap-4 ${
            scrolled
              ? "max-w-4xl rounded-full border border-zinc-200 dark:border-[#313131] bg-white/90 dark:bg-[#191919]/90 backdrop-blur-xl px-4 py-2 shadow-sm"
              : "max-w-6xl py-1"
          }`}
        >
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-7 h-7 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-[#121212] flex items-center justify-center text-xs font-bold tracking-tight">
              O
            </div>
            <span className="font-semibold text-base tracking-tight text-zinc-900 dark:text-white">
              ONA.
            </span>
          </Link>

          {/* Center Nav */}
          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-zinc-600 dark:text-white/60">
            <a
              href="#platform"
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Platform
            </a>
            <a
              href="#architecture"
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Architecture
            </a>
            <Link
              href="/status"
              className="hover:text-zinc-900 dark:hover:text-white transition-colors"
            >
              Status
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-zinc-600 dark:text-white/60 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {signedInUser ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-white/90 text-white dark:text-[#121212] pl-3.5 pr-1.5 py-1.5 text-[13px] font-medium hover:opacity-90 transition-opacity"
              >
                <span>Open Workspace</span>
                <span className="w-6 h-6 rounded-md bg-white/15 dark:bg-[#121212] text-white flex items-center justify-center">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex px-3 py-1.5 text-[13px] font-medium text-zinc-700 dark:text-white/75 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 dark:bg-white/90 text-white dark:text-[#121212] pl-3.5 pr-1.5 py-1.5 text-[13px] font-medium hover:opacity-90 transition-opacity"
                >
                  <span>Get started</span>
                  <span className="w-6 h-6 rounded-md bg-white/15 dark:bg-[#121212] text-white flex items-center justify-center">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-lg text-zinc-700 dark:text-white/75 hover:bg-zinc-900/5 dark:hover:bg-white/10"
            >
              {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="md:hidden mt-2 mx-auto max-w-6xl rounded-xl border border-zinc-200 dark:border-[#313131] bg-white dark:bg-[#191919] p-4 space-y-3 shadow-lg">
            <a
              href="#platform"
              onClick={() => setMobileMenu(false)}
              className="block text-sm font-medium text-zinc-700 dark:text-white/80 py-1.5"
            >
              Platform
            </a>
            <a
              href="#architecture"
              onClick={() => setMobileMenu(false)}
              className="block text-sm font-medium text-zinc-700 dark:text-white/80 py-1.5"
            >
              Architecture
            </a>
            <Link
              href="/status"
              onClick={() => setMobileMenu(false)}
              className="block text-sm font-medium text-zinc-700 dark:text-white/80 py-1.5"
            >
              System Status
            </Link>
            {!signedInUser && (
              <Link
                href="/login"
                onClick={() => setMobileMenu(false)}
                className="block text-sm font-medium text-zinc-900 dark:text-white py-1.5"
              >
                Log in
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Band 1: Full-Bleed Editorial Hero with Atmospheric Landscape */}
      <section className="relative min-h-[92vh] flex items-center justify-center px-6 pt-28 pb-20 overflow-hidden">
        <img
          src="/images/hero-landscape-light.jpg"
          alt="Minimalist daylight alpine horizon"
          className="dark:hidden absolute inset-0 w-full h-full object-cover object-center"
        />
        <img
          src="/images/hero-landscape.jpg"
          alt="Minimalist dusk mountain horizon"
          className="hidden dark:block absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Crisp edge vignette: keeps White Mode mountains vivid while preserving text legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-white dark:from-[#121212]/55 dark:via-[#121212]/45 dark:to-[#121212]"
        />
        <div
          aria-hidden="true"
          className="dark:hidden absolute inset-0 bg-[radial-gradient(ellipse_62%_48%_at_50%_50%,rgba(255,255,255,0.72),transparent_100%)]"
        />

        <div className="relative max-w-4xl mx-auto text-center space-y-7">
          <h1 className="text-4xl sm:text-5xl lg:text-[64px] font-normal tracking-[-0.025em] leading-[1.12] text-zinc-900 dark:text-white/95">
            One platform to run intelligence, studios, social, and commerce
          </h1>

          <p className="max-w-xl mx-auto text-base sm:text-lg text-zinc-600 dark:text-white/65 leading-relaxed">
            Create independent accounts, monitor your own live events, produce media across four studio formats, and collaborate in real time.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {signedInUser ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-3 rounded-lg bg-zinc-900 dark:bg-white/90 text-white dark:text-[#121212] pl-5 pr-2 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity"
              >
                <span>Go to Dashboard</span>
                <span className="w-7 h-7 rounded-md bg-white/15 dark:bg-[#121212] text-white flex items-center justify-center">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>
            ) : (
              <>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-3 rounded-lg bg-zinc-900 dark:bg-white/90 text-white dark:text-[#121212] pl-5 pr-2 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  <span>Create your account</span>
                  <span className="w-7 h-7 rounded-md bg-white/15 dark:bg-[#121212] text-white flex items-center justify-center">
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 dark:border-[#313131] bg-white/90 dark:bg-[#191919]/90 px-5 py-2.5 text-sm font-medium text-zinc-900 dark:text-white/90 hover:bg-zinc-100 dark:hover:bg-[#242424] transition-colors"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Band 2: Micro1-Style Interactive 2-Column Product Showcase */}
      <section id="platform" className="max-w-6xl mx-auto px-6 py-24 sm:py-32">
        <div className="max-w-2xl mx-auto text-center space-y-4 mb-16 sm:mb-20">
          <h2 className="text-3xl sm:text-5xl font-medium tracking-[-0.02em] text-zinc-900 dark:text-white/95">
            ONA Intelligence &amp; Modules
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-white/60 leading-relaxed">
            Every workspace module shares one monochrome design system and isolated user session architecture.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Interactive Selector */}
          <div className="lg:col-span-5 divide-y divide-zinc-200 dark:divide-white/[0.08] border-y border-zinc-200 dark:border-white/[0.08]">
            {SHOWCASE_ITEMS.map((item) => {
              const active = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveKey(item.key)}
                  className="w-full text-left py-5 px-2 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3
                      className={`text-xl sm:text-2xl font-normal tracking-[-0.01em] transition-colors ${
                        active
                          ? "text-zinc-900 dark:text-white/95"
                          : "text-zinc-400 dark:text-white/35 group-hover:text-zinc-700 dark:group-hover:text-white/70"
                      }`}
                    >
                      {item.title}
                    </h3>
                    <ChevronRight
                      className={`w-5 h-5 transition-all ${
                        active
                          ? "text-zinc-900 dark:text-white translate-x-0.5"
                          : "text-zinc-300 dark:text-white/20"
                      }`}
                    />
                  </div>
                  <p
                    className={`mt-2 text-sm leading-relaxed transition-colors ${
                      active
                        ? "text-zinc-600 dark:text-white/65"
                        : "text-zinc-400 dark:text-white/35"
                    }`}
                  >
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Product Artwork + Live Preview */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] overflow-hidden">
              <div className="aspect-[16/9] w-full overflow-hidden border-b border-zinc-200 dark:border-[#313131] bg-[#F4F4F5] dark:bg-[#191919]">
                <img
                  src="/images/ona-showcase.jpg"
                  alt="ONA architectural workspace preview"
                  className="w-full h-full object-cover invert brightness-105 contrast-90 dark:invert-0 dark:brightness-100 dark:contrast-100"
                />
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-white/[0.08] pb-4">
                  <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-zinc-500 dark:text-white/55">
                    {activeShowcase.title}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400 dark:text-white/40">
                    /{activeShowcase.key}
                  </span>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xl sm:text-2xl font-normal text-zinc-900 dark:text-white/95">
                    {activeShowcase.headline}
                  </h4>
                  <p className="text-sm text-zinc-600 dark:text-white/60 leading-relaxed">
                    {activeShowcase.description}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {activeShowcase.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="border border-zinc-200 dark:border-[#313131] bg-white dark:bg-[#121212] p-3.5"
                    >
                      <p className="text-[11px] text-zinc-500 dark:text-white/50">
                        {m.label}
                      </p>
                      <p className="mt-1 text-base sm:text-lg font-mono font-medium text-zinc-900 dark:text-white/95">
                        {m.value}
                      </p>
                    </div>
                  ))}
                </div>

                <ul className="space-y-2 pt-1">
                  {activeShowcase.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-white/75"
                    >
                      <span className="mt-2 w-1 h-1 rounded-full bg-zinc-900 dark:bg-white/70 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={signedInUser ? "/dashboard" : "/signup"}
                  className="w-full inline-flex items-center justify-center gap-2 border border-zinc-300 dark:border-[#313131] bg-white dark:bg-[#121212] hover:bg-zinc-100 dark:hover:bg-[#242424] py-2.5 text-xs font-medium text-zinc-900 dark:text-white/90 transition-colors"
                >
                  <span>{signedInUser ? "Open in Workspace" : "Get started with ONA"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 3: Positioning Statement */}
      <section className="border-y border-zinc-200 dark:border-white/[0.08] py-16 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-5">
          <p className="text-2xl sm:text-4xl font-normal tracking-[-0.015em] text-zinc-900 dark:text-white/90">
            Built for independent creators, teams, and multi-user operations
          </p>
          <p className="text-xs font-mono uppercase tracking-[0.16em] text-zinc-400 dark:text-white/40">
            Events · Studios · Social · Marketplace · Intelligence
          </p>
        </div>
      </section>

      {/* Band 4: Architecture Cards (Micro1 sharp 3-column monochrome grid) */}
      <section id="architecture" className="max-w-6xl mx-auto px-6 py-24 sm:py-32">
        <div className="max-w-2xl mx-auto text-center space-y-4 mb-14">
          <h2 className="text-3xl sm:text-5xl font-medium tracking-[-0.02em] text-zinc-900 dark:text-white/95">
            Scalable Architecture
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-white/60 leading-relaxed">
            Every user account operates with isolated sessions, independent event tracking, and verified service health.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: "Multi-User Isolation",
              sub: "Individual accounts & scrypt session cookies",
              bars: [
                { label: "Per-User Events", pct: "100%", primary: true },
                { label: "Studio Ownership", pct: "100%", primary: false },
                { label: "Research Notes", pct: "100%", primary: false },
              ],
            },
            {
              title: "Studio & Social Engine",
              sub: "4 media categories + Telegram-style channels",
              bars: [
                { label: "Live Streaming & Sports", pct: "96%", primary: true },
                { label: "Movies & Kids", pct: "92%", primary: false },
                { label: "Groups & Communities", pct: "90%", primary: false },
              ],
            },
            {
              title: "Commerce & Monitoring",
              sub: "Apple-style storefront + live health probes",
              bars: [
                { label: "Storefront & Bag", pct: "98%", primary: true },
                { label: "Live Health API", pct: "99%", primary: false },
                { label: "Responsive UI", pct: "100%", primary: false },
              ],
            },
          ].map((card) => (
            <div
              key={card.title}
              className="border border-zinc-200 dark:border-[#313131] bg-[#FAFAFA] dark:bg-[#191919] p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-1.5">
                <h3 className="text-xl font-normal text-zinc-900 dark:text-white/95">
                  {card.title}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-white/55">
                  {card.sub}
                </p>
              </div>

              <div className="space-y-3.5">
                {card.bars.map((bar) => (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-700 dark:text-white/80">
                        {bar.label}
                      </span>
                      <span className="font-mono text-zinc-500 dark:text-white/55">
                        {bar.pct}
                      </span>
                    </div>
                    <div className="h-1.5 bg-zinc-200 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full ${
                          bar.primary
                            ? "bg-zinc-900 dark:bg-white/90"
                            : "bg-zinc-400 dark:bg-white/30"
                        }`}
                        style={{ width: bar.pct }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <Link
                href="/status"
                className="w-full inline-flex items-center justify-center border border-zinc-200 dark:border-[#313131] bg-white dark:bg-[#121212] hover:bg-zinc-100 dark:hover:bg-[#242424] py-2 text-xs font-medium text-zinc-800 dark:text-white/85 transition-colors"
              >
                Inspect system status
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href={signedInUser ? "/dashboard" : "/signup"}
            className="inline-flex items-center gap-3 rounded-lg bg-zinc-900 dark:bg-white/90 text-white dark:text-[#121212] pl-5 pr-2 py-2.5 text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <span>{signedInUser ? "Enter Dashboard" : "Launch your workspace"}</span>
            <span className="w-7 h-7 rounded-md bg-white/15 dark:bg-[#121212] text-white flex items-center justify-center">
              <ChevronRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* Band 5: Editorial Footer */}
      <footer className="border-t border-zinc-200 dark:border-white/[0.08] py-16 px-6">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <h2 className="text-2xl sm:text-4xl font-normal tracking-[-0.015em] text-zinc-900 dark:text-white/90 max-w-lg">
              Everything you create, connected in one workspace
            </h2>
            <Link
              href="/signup"
              className="text-xs font-mono uppercase tracking-[0.14em] text-zinc-900 dark:text-white hover:underline"
            >
              Start workspace →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 pt-6 border-t border-zinc-200/70 dark:border-white/[0.06] text-xs">
            <div className="space-y-3">
              <p className="font-semibold text-zinc-900 dark:text-white">
                ONA.
              </p>
              <p className="text-zinc-500 dark:text-white/50 leading-relaxed">
                Multi-user platform for intelligence, studios, social channels, and digital commerce.
              </p>
            </div>
            <div className="space-y-2.5">
              <p className="font-semibold text-zinc-900 dark:text-white">
                Workspace
              </p>
              <Link href="/dashboard" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                Overview &amp; Events
              </Link>
              <Link href="/studios" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                Studios
              </Link>
              <Link href="/social" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                Social
              </Link>
              <Link href="/marketplace" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                Marketplace
              </Link>
            </div>
            <div className="space-y-2.5">
              <p className="font-semibold text-zinc-900 dark:text-white">
                Account
              </p>
              <Link href="/signup" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                Sign up
              </Link>
              <Link href="/login" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                Log in
              </Link>
              <Link href="/account" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                Account settings
              </Link>
            </div>
            <div className="space-y-2.5">
              <p className="font-semibold text-zinc-900 dark:text-white">
                Reliability
              </p>
              <Link href="/status" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                System Status
              </Link>
              <Link href="/intelligence" className="block text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white">
                Intelligence
              </Link>
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-[11px] text-zinc-400 dark:text-white/40">
            <span>© {new Date().getFullYear()} ONA Platform. All rights reserved.</span>
            <span className="font-mono">Operational · Multi-User Ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
