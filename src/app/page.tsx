"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Clapperboard,
  FileCheck2,
  Lock,
  Menu,
  Moon,
  Repeat,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";

type ModuleKey = "offers" | "milestones" | "pow" | "retainers" | "studios";

interface EnemModule {
  key: ModuleKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  summary: string;
  capabilities: string[];
  route: string;
  previewBadge: string;
  previewRoute: string;
  previewMetrics: { label: string; value: string }[];
  previewFooter: string;
}

const MODULES: EnemModule[] = [
  {
    key: "offers",
    label: "1-Link Offers",
    icon: FileCheck2,
    title: "Shareable 1-Link Service Offers",
    summary:
      "Publish fixed-scope packages with clear turnaround, revision limits, and zero-login client checkout.",
    capabilities: [
      "Clean /offer/@handle/slug checkout link",
      "Transparent protection fee split (client, creator, or 50/50)",
      "Scope checklist and verified PoW social proof inline",
    ],
    route: "/offers",
    previewBadge: "Zero-Login Checkout",
    previewRoute: "/offer/@handle/mvp-build",
    previewMetrics: [
      { label: "Fee Cap", value: "$75 Max" },
      { label: "Client Login", value: "None" },
      { label: "Time to Fund", value: "< 90s" },
    ],
    previewFooter: "1-Link Storefront · Scope Snapshot · Instant Contract",
  },
  {
    key: "milestones",
    label: "Milestones",
    icon: Lock,
    title: "Held-Funds Milestone Protection",
    summary:
      "Every funded milestone is recorded in a strictly balanced double-entry ledger until delivery approval.",
    capabilities: [
      "SUM(debits) === SUM(credits) enforced on every transaction",
      "SHA-256 hashed delivery bundles with revision tracking",
      "7-day auto-release countdown & structured dispute freeze",
    ],
    route: "/offers",
    previewBadge: "Double-Entry Ledger",
    previewRoute: "/c/tok_milestone",
    previewMetrics: [
      { label: "Ledger", value: "Balanced" },
      { label: "Auto-Release", value: "7 Days" },
      { label: "Integrity", value: "Idempotent" },
    ],
    previewFooter: "Held Liability · SHA-256 Delivery · Approved Release",
  },
  {
    key: "pow",
    label: "Proof of Work",
    icon: BadgeCheck,
    title: "Cryptographic Ed25519 PoW Cards",
    summary:
      "Approved milestones automatically mint tamper-proof Proof-of-Work certificates verifiable by any client.",
    capabilities: [
      "Ed25519 signed canonical JSON payload (POW-YYYY-XXXXXX)",
      "3-tier privacy: Public Full, NDA Redacted, or Private Token",
      "Embeddable Markdown verification badge for GitHub & LinkedIn",
    ],
    route: "/portfolio",
    previewBadge: "Ed25519 Verified",
    previewRoute: "/verify/POW-2026",
    previewMetrics: [
      { label: "Signature", value: "Ed25519" },
      { label: "Privacy", value: "3 Tiers" },
      { label: "Verify", value: "Public API" },
    ],
    previewFooter: "SHA-256 Digest · Ed25519 Key · NDA-Safe Verification",
  },
  {
    key: "retainers",
    label: "Retainers",
    icon: Repeat,
    title: "1-Click Repeat Client Retainers",
    summary:
      "Convert completed milestones into monthly or biweekly retainers with automatic loyalty fee drops.",
    capabilities: [
      "Monthly and biweekly recurring billing cycles",
      "Protection fee drops from 3.5% to 1.5% on cycle #3+",
      "Automated balanced ledger postings per billing cycle",
    ],
    route: "/retainers",
    previewBadge: "Loyalty Fee Drop",
    previewRoute: "/retainers",
    previewMetrics: [
      { label: "Starter Fee", value: "3.5%" },
      { label: "Cycle 3+ Fee", value: "1.5%" },
      { label: "Cadence", value: "Biweekly/Mo" },
    ],
    previewFooter: "Recurring Retainers · Loyalty Rate · Zero Leakage",
  },
  {
    key: "studios",
    label: "Studios & Events",
    icon: Clapperboard,
    title: "Independent Events, Studios, Social & Store",
    summary:
      "Run per-user events, 4-category media studios, Telegram-style channels, and digital storefronts together.",
    capabilities: [
      "Per-user isolated events monitor (Scheduled, Live, Paused, Completed)",
      "4 studio categories: Live Streaming, Movies, Sports, Kids",
      "Channels, Groups, Communities & Apple-style Marketplace",
    ],
    route: "/dashboard",
    previewBadge: "Multi-User Workspace",
    previewRoute: "/dashboard",
    previewMetrics: [
      { label: "Isolation", value: "Per-User" },
      { label: "Studios", value: "4 Formats" },
      { label: "Auth", value: "Supabase SSR" },
    ],
    previewFooter: "Events Monitor · Studios · Social · Marketplace",
  },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activeKey, setActiveKey] = useState<ModuleKey>("offers");
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = localStorage.getItem("ona_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");

    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });

    fetch("/api/account", { cache: "no-store", credentials: "include" })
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

  function selectModule(key: ModuleKey) {
    setActiveKey(key);
    const el = document.getElementById("modules");
    if (el) el.scrollIntoView({ behavior: "smooth" });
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
                Capabilities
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
              Capabilities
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

      {/* Hero Section: Framed Atmospheric Canvas + Interactive Module Bar */}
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

          <div className="relative flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-300/80 dark:border-white/15 bg-white/80 dark:bg-[#18191E]/80 backdrop-blur-sm text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
              ENEM · Proof-of-Work &amp; Milestone Protection
            </span>
          </div>

          <div className="relative max-w-2xl space-y-6 my-auto py-10">
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-medium tracking-[-0.03em] leading-[1.08] text-zinc-900 dark:text-white">
              1-link offers, protected milestones, and verified Proof-of-Work.
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed max-w-xl">
              Share zero-login client checkout links, hold funds in a balanced double-entry ledger, mint Ed25519 Proof-of-Work certificates, and manage studios and events in one workspace.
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

          {/* Bottom Module Quick-Select Bar */}
          <div className="relative grid grid-cols-2 sm:grid-cols-5 gap-2 pt-4 border-t border-zinc-300/60 dark:border-white/10">
            {MODULES.map((m) => {
              const Icon = m.icon;
              const isSelected = m.key === activeKey;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => selectModule(m.key)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl backdrop-blur-sm border text-xs font-medium transition-colors cursor-pointer text-left ${
                    isSelected
                      ? "bg-zinc-900 dark:bg-white text-white dark:text-[#111215] border-zinc-900 dark:border-white"
                      : "bg-white/75 dark:bg-[#18191E]/75 border-zinc-200/80 dark:border-white/[0.08] text-zinc-800 dark:text-zinc-200 hover:bg-white dark:hover:bg-[#22232A]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  <span className="truncate">{m.label}</span>
                </button>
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
              Platform Capabilities
            </p>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-zinc-900 dark:text-white">
              Built for trusted client delivery and verified proof.
            </h2>
          </div>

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

        {/* Dynamic 12-Col Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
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
                {signedInUser
                  ? `Open ${activeModule.label}`
                  : `Get started with ${activeModule.label}`}
              </span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Dynamic Module Preview Card */}
          <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-[#F4F4F5] dark:bg-[#191919] overflow-hidden flex flex-col">
            <div className="relative h-56 sm:h-64 overflow-hidden border-b border-zinc-200 dark:border-white/[0.08]">
              <img
                src="/images/ona-showcase.jpg"
                alt="ENEM workspace architecture"
                className="w-full h-full object-cover invert brightness-105 contrast-90 dark:invert-0 dark:brightness-100 dark:contrast-100"
              />
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-[#111215]/90 border border-zinc-200 dark:border-white/10 text-[11px] font-mono text-zinc-800 dark:text-zinc-200">
                  {activeModule.previewBadge}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-[#111215]/90 border border-zinc-200 dark:border-white/10 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  {activeModule.previewRoute}
                </span>
              </div>
            </div>

            <div className="p-6 bg-white dark:bg-[#17181C] flex-1 flex flex-col justify-between gap-5">
              <div className="grid grid-cols-3 gap-3">
                {activeModule.previewMetrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-[#FAFAFA] dark:bg-[#111215] p-3.5"
                  >
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      {m.label}
                    </p>
                    <p className="text-sm sm:text-base font-mono font-semibold text-zinc-900 dark:text-white mt-1">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-zinc-200/80 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-medium text-zinc-900 dark:text-white">
                  {activeModule.label}
                </span>
                <span className="font-mono text-zinc-500 dark:text-zinc-400">
                  {activeModule.previewFooter}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Section */}
      <section
        id="workflow"
        className="border-y border-zinc-200 dark:border-white/[0.06] bg-[#FAFAFA] dark:bg-[#141519] py-20 px-5 sm:px-8"
      >
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="max-w-xl space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
              How It Works
            </p>
            <h2 className="text-3xl font-medium tracking-[-0.02em] text-zinc-900 dark:text-white">
              From 1-link offer to verified Proof-of-Work in three steps.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: "01",
                title: "Publish a 1-link offer",
                desc: "Define scope, turnaround, revision limits, and fee split. Share a clean link clients can fund without creating an account.",
              },
              {
                step: "02",
                title: "Deliver with SHA-256 proof",
                desc: "Funded milestones sit in a balanced double-entry ledger until you submit a hashed delivery and the client clicks Approve.",
              },
              {
                step: "03",
                title: "Mint Ed25519 Proof-of-Work",
                desc: "Every approved delivery automatically mints an Ed25519-signed certificate and unlocks 1-click repeat retainers.",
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

      {/* Public Non-Bouncing ENEM Footer */}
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
            <a href="#modules" className="hover:text-zinc-900 dark:hover:text-white">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-zinc-900 dark:hover:text-white">
              How it works
            </a>
            <Link href="/status" className="hover:text-zinc-900 dark:hover:text-white">
              Status
            </Link>
            <Link href="/terms" className="hover:text-zinc-900 dark:hover:text-white">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-zinc-900 dark:hover:text-white">
              Privacy
            </Link>
            <Link href="/login" className="hover:text-zinc-900 dark:hover:text-white">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-zinc-900 dark:hover:text-white">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
