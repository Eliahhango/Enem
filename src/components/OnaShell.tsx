"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Clapperboard,
  Cpu,
  FileCheck2,
  LayoutGrid,
  Moon,
  Repeat,
  Search,
  Store,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";
import { AgentBriefPanel } from "./ui/AgentBriefPanel";

const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/offers", label: "Offers & Contracts", icon: FileCheck2 },
  { href: "/portfolio", label: "Proof of Work", icon: BadgeCheck },
  { href: "/retainers", label: "Retainers", icon: Repeat },
  { href: "/intelligence", label: "Intelligence", icon: BookOpen },
  { href: "/studios", label: "Studios", icon: Clapperboard },
];

const NETWORK_NAV = [
  { href: "/social", label: "Social", icon: Users },
  { href: "/marketplace", label: "Marketplace", icon: Store },
];

const ALL_NAV = [
  ...WORKSPACE_NAV,
  ...NETWORK_NAV,
  { href: "/account", label: "Account", icon: User },
  { href: "/status", label: "Status", icon: Cpu },
];

const WORKSPACE_ROUTES = new Set([
  "/dashboard",
  "/offers",
  "/portfolio",
  "/retainers",
  "/intelligence",
  "/studios",
  "/social",
  "/marketplace",
  "/account",
]);

export function OnaShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [agentOpen, setAgentOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  const isWorkspaceRoute = WORKSPACE_ROUTES.has(pathname);

  const currentNav =
    ALL_NAV.find((item) => item.href === pathname) || ALL_NAV[0];

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem("ona_theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("ona_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/account", { cache: "no-store", credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const signedIn = Boolean(d.user?.signedIn);
        setUserEmail(signedIn ? d.user.email : null);
        setAuthChecked(true);
        if (!signedIn && isWorkspaceRoute) {
          router.replace(`/login?next=${encodeURIComponent(pathname)}`);
        }
      })
      .catch(() => {
        if (!cancelled) setAuthChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, isWorkspaceRoute, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setAgentOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredRoutes = ALL_NAV.filter((n) =>
    n.label.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  if (!mounted) {
    return (
      <div
        className="min-h-screen bg-[#ECECEF] dark:bg-[#111113]"
        suppressHydrationWarning
      />
    );
  }

  if (!isWorkspaceRoute) {
    return <>{children}</>;
  }

  if (authChecked && !userEmail) {
    return (
      <div className="min-h-screen bg-[#ECECEF] dark:bg-[#090A0D] flex items-center justify-center text-xs text-zinc-500 dark:text-[#8A8F98]">
        Redirecting to sign in…
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#ECECEF] dark:bg-[#181920] text-zinc-900 dark:text-[#EDEDEF] md:p-2.5 md:gap-2.5 transition-colors">
      {/* Left Navigation Rail */}
      <aside className="hidden md:flex md:w-[230px] md:flex-col md:shrink-0 justify-between py-3 px-2.5 text-zinc-600 dark:text-zinc-300">
        <div className="space-y-6">
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#111113] dark:bg-white text-white dark:text-[#111113] flex items-center justify-center text-xs font-bold tracking-tight">
                E
              </div>
              <div>
                <span className="font-semibold text-sm text-zinc-900 dark:text-white tracking-tight block leading-none">
                  ENEM
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">
                  v2.0 workspace
                </span>
              </div>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400" title="System Online" />
          </Link>

          {/* Navigation Groups */}
          <div className="space-y-5">
            <div className="space-y-1">
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">
                Main
              </p>
              {WORKSPACE_NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? "bg-white dark:bg-white text-[#111113] font-semibold shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/6 hover:text-zinc-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="space-y-1">
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">
                Network &amp; Commerce
              </p>
              {NETWORK_NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? "bg-white dark:bg-white text-[#111113] font-semibold shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/6 hover:text-zinc-900 dark:hover:text-zinc-100"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="space-y-1">
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">
                Configuration
              </p>
              <Link
                href="/account"
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all ${
                  pathname === "/account"
                    ? "bg-white dark:bg-white text-[#111113] font-semibold shadow-xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/6 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                <span>Account</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Rail Status */}
        <div className="space-y-2 pt-3 border-t border-zinc-200 dark:border-white/10">
          <button
            type="button"
            onClick={() => setAgentOpen(true)}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/80 dark:bg-white/6 hover:bg-white dark:hover:bg-white/10 border border-zinc-200/80 dark:border-transparent text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-900 dark:text-white truncate">
                  Workspace Agent
                </p>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                  Run live audit
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          </button>

          <Link
            href="/account"
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <div className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-[10px] font-semibold text-zinc-700 dark:text-zinc-200 shrink-0">
              {userEmail ? userEmail[0].toUpperCase() : "?"}
            </div>
            <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
              {userEmail || "Sign in"}
            </span>
          </Link>
        </div>
      </aside>

      {/* Framed Workspace Sheet (Unified Dark/Light across ALL pages) */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#F8F9FB] dark:bg-[#14151B] text-zinc-900 dark:text-[#EDEDEF] md:rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-white/[0.08] shadow-sm transition-colors">
        {/* Top Utility Bar */}
        <header className="h-13 shrink-0 border-b border-zinc-200/80 dark:border-white/[0.06] bg-white/90 dark:bg-[#14151B]/90 backdrop-blur-md px-4 sm:px-7 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="md:hidden font-bold text-zinc-900 dark:text-white">
              ENEM
            </span>
            <span className="text-zinc-400 dark:text-zinc-500 hidden md:inline">
              ENEM
            </span>
            <span className="text-zinc-300 dark:text-zinc-700 hidden md:inline">
              /
            </span>
            <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
              {currentNav.label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#111216] hover:bg-zinc-100 dark:hover:bg-[#17181E] text-xs text-zinc-500 dark:text-zinc-400 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
              <span>Quick jump…</span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-[#090A0D] border border-zinc-200 dark:border-white/[0.08] text-zinc-400 dark:text-zinc-500">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={
                theme === "dark"
                  ? "Switch to Light Theme"
                  : "Switch to Dark Theme"
              }
              aria-label="Toggle theme"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] hover:bg-zinc-50 dark:hover:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden lg:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="hidden lg:inline">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAgentOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#111216] hover:bg-zinc-50 dark:hover:bg-[#17181E] text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              <span className="hidden sm:inline">Agent Ready</span>
            </button>

            <Link
              href="/account"
              className="px-3 py-1.5 rounded-lg bg-[#111113] dark:bg-white/[0.08] hover:bg-zinc-800 dark:hover:bg-white/[0.14] text-white text-xs font-medium border border-transparent dark:border-white/[0.08] transition-colors"
            >
              {userEmail ? "Account" : "Sign in"}
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 pb-24 md:pb-10 w-full max-w-[1340px] mx-auto animate-enter">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 h-15 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border-t border-zinc-200 dark:border-white/[0.08] grid grid-cols-6 z-30">
        {ALL_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active
                  ? "text-zinc-900 dark:text-white font-semibold"
                  : "text-zinc-400 dark:text-zinc-500"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Quick Jump Modal (Ctrl+K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-start justify-center pt-24 p-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.08] shadow-2xl overflow-hidden animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-white/[0.06] flex items-center gap-2.5">
              <Search className="w-4 h-4 text-zinc-400" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to module..."
                className="flex-1 text-sm bg-transparent text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 space-y-0.5">
              {filteredRoutes.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      router.push(item.href);
                      setCmdOpen(false);
                      setCmdQuery("");
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-left text-xs font-medium text-zinc-800 dark:text-zinc-200"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-zinc-500" />
                      {item.label}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400">
                      {item.href}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Agentic Workspace Drawer */}
      <AgentBriefPanel open={agentOpen} onClose={() => setAgentOpen(false)} />
    </div>
  );
}
