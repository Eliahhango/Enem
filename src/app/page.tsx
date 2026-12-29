"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clapperboard,
  Menu,
  Moon,
  ShieldCheck,
  Store,
  Sun,
  Users,
  X,
} from "lucide-react";

type ModuleKey = "events" | "studios" | "social" | "marketplace" | "intelligence";

interface OnaModule {
  key: ModuleKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  summary: string;
  capabilities: string[];
  route: string;
}

const MODULES: OnaModule[] = [
  {
    key: "events",
    label: "Events",
    icon: Activity,
    title: "Independent Event Creation & Live Monitoring",
    summary:
      "Every account manages its own schedule of broadcasts, launches, and workshops with isolated lifecycle controls.",
    capabilities: [
      "Per-user isolated event creation & deletion",
      "Real-time status switching (Scheduled, Live, Paused, Completed)",
      "Stream route, schedule, and attendee tracking",
    ],
    route: "/dashboard",
  },
  {
    key: "studios",
    label: "Studios",
    icon: Clapperboard,
    title: "Four-Format Production Pipeline",
    summary:
      "Organize, filter, and advance productions across Live Streaming, Movies, Sports, and Kids.",
    capabilities: [
      "Dedicated category filtering across 4 media formats",
      "Inline stage updates from Planning to Completed",
      "Schedule and master runtime metadata per project",
    ],
    route: "/studios",
  },
  {
    key: "social",
    label: "Social",
    icon: Users,
    title: "Channels, Groups, Communities & Direct Chat",
    summary:
      "Two-pane messaging workspace with search, unread counters, pinned announcements, reactions, and file sharing.",
    capabilities: [
      "Direct chats, Groups, Channels, and Communities",
      "Real media & document uploads in conversation",
      "Pin important updates and react inline",
    ],
    route: "/social",
  },
  {
    key: "marketplace",
    label: "Marketplace",
    icon: Store,
    title: "Curated Storefront & Bag Checkout",
    summary:
      "Discover digital products, services, and playbooks with spec drawers, multi-currency pricing, and Bag checkout.",
    capabilities: [
      "Category shelf and spotlight product discovery",
      "Slide-over Product Detail and Shopping Bag drawers",
      "Self-serve offer publishing for creators",
    ],
    route: "/marketplace",
  },
  {
    key: "intelligence",
    label: "Intelligence",
    icon: BookOpen,
    title: "Research Notes & Workspace Audits",
    summary:
      "Capture personal research notes and run live multi-step diagnostics across your connected modules.",
    capabilities: [
      "Account-scoped research notes store",
      "Live 4-step workspace audit agent",
      "Keyboard command jump (⌘K) across routes",
    ],
    route: "/intelligence",
  },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeKey, setActiveKey] = useState<ModuleKey>("events");
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("ona_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");

    const onScroll = () => setScrolled(window.scrollY > 40);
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

  const activeModule =
    MODULES.find((m) => m.key === activeKey) || MODULES[0];
  const ActiveIcon = activeModule.icon;

  return (
    <div className="min-h-screen bg-white dark:bg-[#111215] text-zinc-900 dark:text-[#EDEDEF] transition-colors selection:bg-zinc-900 selection:text-white dark:selection:bg-white dark:selection:text-[#111215]">
      {/* Sticky Top Navigation */}
      <header
        className={`sticky top-0 z-40 transition-all duration-200 border-b ${
          scrolled
            ? "bg-white/90 dark:bg-[#111215]/90 backdrop-blur-xl border-zinc-200/80 dark:border-white/[0.08]"
            : "bg-white/75 dark:bg-[#111215]/75 backdrop-blur-md border-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-[#111215] flex items-center justify-center text-xs font-bold tracking-tight">
                E
              </div>
              <span className="font-semibold text-sm tracking-tight text-zinc-900 dark:text-white">
                ENEM
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
              <a
                href="#modules"
                className="hover:text-zinc-900 dark:hover:text-white transition-colors"
              >
                Workspace
              </a>
              <a
                href="#workflow"
                className="hover:text-zinc-900 dark:hover:text-white transition-colors"
              >
                How it works
              </a>
              <Link
                href="/status"
                className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-white transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-900 dark:bg-white" />
                Status
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] px-4 py-2 text-[13px] font-medium hover:opacity-90 transition-opacity"
              >
                <span>Open Dashboard</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex px-3.5 py-2 rounded-xl text-[13px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] px-4 py-2 text-[13px] font-medium hover:opacity-90 transition-opacity"
                >
                  <span>Start workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
            >
              {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="md:hidden border-t border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111215] px-5 py-4 space-y-2">
            <a
              href="#modules"
              onClick={() => setMobileMenu(false)}
              className="block py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200"
            >
              Workspace
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileMenu(false)}
              className="block py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200"
            >
              How it works
            </a>
            <Link
              href="/status"
              onClick={() => setMobileMenu(false)}
              className="block py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200"
            >
              System Status
            </Link>
            {!signedInUser && (
              <Link
                href="/login"
                onClick={() => setMobileMenu(false)}
                className="block py-2 text-sm font-medium text-zinc-900 dark:text-white"
              >
                Sign in
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Hero Section: Framed Atmospheric Canvas + Quick Module Strip */}
      <section className="px-4 sm:px-8 pt-6 pb-16">
        <div className="max-w-6xl mx-auto relative rounded-3xl overflow-hidden border border-zinc-200 dark:border-white/[0.08] min-h-[560px] sm:min-h-[620px] flex flex-col justify-between p-7 sm:p-12 lg:p-16">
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
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/70 to-white/20 dark:from-[#111215]/90 dark:via-[#111215]/70 dark:to-[#111215]/25"
          />

          {/* Top Tag */}
          <div className="relative flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-300/80 dark:border-white/15 bg-white/80 dark:bg-[#18191E]/80 backdrop-blur-sm text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
              ENEM Multi-User Platform
            </span>
          </div>

          {/* Left-Aligned Editorial Headline (Distinct from centered Micro1 hero) */}
          <div className="relative max-w-2xl space-y-6 my-auto py-10">
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-medium tracking-[-0.03em] leading-[1.08] text-zinc-900 dark:text-white">
              One unified workspace for events, studios, social, and commerce.
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-xl">
              Create an independent account to monitor live events, run four-format studio pipelines, message communities, and publish products.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {signedInUser ? (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] px-5 py-3 text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  <span>Continue to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] px-5 py-3 text-sm font-medium hover:opacity-90 transition-opacity"
                  >
                    <span>Create free account</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 dark:border-white/15 bg-white/85 dark:bg-[#18191E]/85 backdrop-blur-sm px-5 py-3 text-sm font-medium text-zinc-900 dark:text-white hover:bg-white dark:hover:bg-[#22232A] transition-colors"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Bottom Module Quick-Jump Bar */}
          <div className="relative grid grid-cols-2 sm:grid-cols-5 gap-2 pt-4 border-t border-zinc-300/60 dark:border-white/10">
            {MODULES.map((m) => {
              const Icon = m.icon;
              return (
                <a
                  key={m.key}
                  href="#modules"
                  onClick={() => setActiveKey(m.key)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/75 dark:bg-[#18191E]/75 backdrop-blur-sm border border-zinc-200/80 dark:border-white/[0.08] text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-white dark:hover:bg-[#22232A] transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
                  <span className="truncate">{m.label}</span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bento Workspace Explorer */}
      <section id="modules" className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
              Connected Modules
            </p>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-zinc-900 dark:text-white">
              Everything you operate, under one roof.
            </h2>
          </div>

          {/* Horizontal Pill Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181C]">
            {MODULES.map((m) => {
              const active = m.key === activeKey;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setActiveKey(m.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-zinc-900 dark:bg-white text-white dark:text-[#111215]"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 12-Col Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Active Module Detail Card */}
          <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#17181C] p-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111215] flex items-center justify-center text-zinc-900 dark:text-white">
                <ActiveIcon className="w-5 h-5" />
              </div>

              <div className="space-y-2.5">
                <h3 className="text-2xl font-medium tracking-tight text-zinc-900 dark:text-white">
                  {activeModule.title}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {activeModule.summary}
                </p>
              </div>

              <ul className="space-y-2.5 pt-2 border-t border-zinc-200/80 dark:border-white/[0.06]">
                {activeModule.capabilities.map((cap) => (
                  <li
                    key={cap}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-zinc-900 dark:bg-white shrink-0" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href={signedInUser ? activeModule.route : "/signup"}
              className="inline-flex items-center justify-between rounded-xl border border-zinc-300 dark:border-white/10 bg-white dark:bg-[#111215] px-4 py-2.5 text-xs font-medium text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-[#1F2026] transition-colors"
            >
              <span>
                {signedInUser ? `Open ${activeModule.label}` : "Create account to access"}
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Architectural Render Card */}
          <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-[#F4F4F5] dark:bg-[#191919] overflow-hidden flex flex-col">
            <div className="flex-1 min-h-[280px] sm:min-h-[340px] relative overflow-hidden">
              <img
                src="/images/ona-showcase.jpg"
                alt="ENEM workspace architecture"
                className="w-full h-full object-cover invert brightness-105 contrast-90 dark:invert-0 dark:brightness-100 dark:contrast-100"
              />
            </div>
            <div className="px-6 py-4 border-t border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181C] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-medium text-zinc-900 dark:text-white">
                Isolated Multi-User Architecture
              </span>
              <span className="font-mono text-zinc-500 dark:text-zinc-400">
                Scrypt Auth · Per-User Events · Real-Time Health
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Section */}
      <section id="workflow" className="border-y border-zinc-200 dark:border-white/[0.06] bg-[#FAFAFA] dark:bg-[#141519] py-20 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="max-w-xl space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
              How It Works
            </p>
            <h2 className="text-3xl font-medium tracking-[-0.02em] text-zinc-900 dark:text-white">
              From sign-up to live operations in three steps.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: "01",
                title: "Create your account",
                desc: "Register with your name, role, and password. Every workspace gets an isolated session cookie and private store.",
              },
              {
                step: "02",
                title: "Configure events & studios",
                desc: "Schedule your own events, spin up studio productions across 4 formats, or launch social channels and store offers.",
              },
              {
                step: "03",
                title: "Monitor everything live",
                desc: "Track live event statuses, inspect system health metrics, and collaborate with your community in real time.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#17181C] p-6 space-y-4"
              >
                <span className="inline-block text-xs font-mono text-zinc-400 dark:text-zinc-500">
                  {item.step}
                </span>
                <h3 className="text-lg font-medium text-zinc-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA Band */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-20">
        <div className="rounded-3xl border border-zinc-200 dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#17181C] p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-lg">
            <h2 className="text-2xl sm:text-3xl font-medium tracking-tight text-zinc-900 dark:text-white">
              Ready to launch your own ENEM workspace?
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Create your account or inspect live platform reliability before getting started.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/status"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 dark:border-white/10 bg-white dark:bg-[#111215] px-4 py-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1F2026] transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>System Status</span>
            </Link>
            <Link
              href={signedInUser ? "/dashboard" : "/signup"}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-[#111215] px-5 py-2.5 text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <span>{signedInUser ? "Open Dashboard" : "Get started"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Clean ENEM Footer */}
      <footer className="border-t border-zinc-200 dark:border-white/[0.08] py-10 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-[#111215] flex items-center justify-center text-[10px] font-bold">
              E
            </div>
            <span className="font-medium text-zinc-900 dark:text-white">ENEM</span>
            <span>· © {new Date().getFullYear()}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link href="/dashboard" className="hover:text-zinc-900 dark:hover:text-white">
              Dashboard
            </Link>
            <Link href="/studios" className="hover:text-zinc-900 dark:hover:text-white">
              Studios
            </Link>
            <Link href="/social" className="hover:text-zinc-900 dark:hover:text-white">
              Social
            </Link>
            <Link href="/marketplace" className="hover:text-zinc-900 dark:hover:text-white">
              Marketplace
            </Link>
            <Link href="/status" className="hover:text-zinc-900 dark:hover:text-white">
              Status
            </Link>
            <Link href="/login" className="hover:text-zinc-900 dark:hover:text-white">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
