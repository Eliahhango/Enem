"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LogIn, LogOut, ShieldCheck, UserCircle2, UserPlus } from "lucide-react";
import { SurfaceCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function AccountPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [display, setDisplay] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);

  async function refresh() {
    try {
      const res = await fetch("/api/account");
      const data = await res.json();
      if (data.user?.signedIn) {
        setCurrent(data.user.email);
        setEmail(data.user.email || "");
        setDisplay(data.user.displayName || "");
      } else {
        setCurrent(null);
      }
    } catch {
      setCurrent(null);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function run(mode: "login" | "signup" | "logout") {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ mode, email, password, displayName: display }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Account action failed.");
      setNote(data.message || "");
      if (mode === "logout") {
        router.push("/login");
        return;
      }
      await refresh();
    } catch (err) {
      setNote(
        err instanceof Error
          ? err.message
          : "Account action could not be completed."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-white/[0.07]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
            Configuration
          </p>
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-zinc-900 dark:text-[#EDEDEF] leading-tight mt-1">
            Account
          </h1>
          <p className="text-[13px] text-zinc-500 dark:text-[#8A8F98] mt-1">
            Manage your ENEM identity, active session, and workspace security.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-[#111216] text-xs font-medium text-zinc-600 dark:text-[#A1A1AA]">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              current ? "bg-emerald-500" : "bg-zinc-400"
            }`}
          />
          <span>{current ? "Active Session" : "Signed Out"}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-7 p-6 space-y-5">
          {current ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3.5 pb-4 border-b border-zinc-100 dark:border-white/[0.06]">
                <div className="w-12 h-12 rounded-full bg-[#111113] dark:bg-[#EDEDEF] text-white dark:text-[#090A0D] flex items-center justify-center text-base font-semibold shrink-0">
                  {(display || current)[0]?.toUpperCase() || "E"}
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-[#EDEDEF] truncate">
                    {display || "ENEM Member"}
                  </h2>
                  <p className="text-xs font-mono text-zinc-500 dark:text-[#8A8F98] truncate">
                    {current}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {["Intelligence", "Studios", "Social", "Store"].map((mod) => (
                  <div
                    key={mod}
                    className="px-3 py-2.5 rounded-xl border border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-[#16171D]"
                  >
                    <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 dark:text-[#63666F]">
                      Module
                    </p>
                    <p className="text-xs font-semibold text-zinc-800 dark:text-[#EDEDEF] mt-0.5">
                      {mod}
                    </p>
                  </div>
                ))}
              </div>

              <p className="text-xs text-zinc-600 dark:text-[#8A8F98] bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] rounded-xl p-3.5 leading-relaxed">
                Your Intelligence notes, Studio productions, Social channels, and
                Store listings are scoped directly to this account.
              </p>

              <Button
                type="button"
                variant="secondary"
                loading={busy}
                onClick={() => run("logout")}
              >
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] flex items-center justify-center text-zinc-700 dark:text-zinc-300">
                <UserCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  Join ENEM or sign in.
                </h2>
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98] mt-1 leading-relaxed">
                  Create your account to publish posts, manage productions and list
                  products or services.
                </p>
              </div>

              <div className="space-y-3.5">
                <label className="block">
                  <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                    Display name (for new accounts)
                  </span>
                  <input
                    id="account-display"
                    name="account-display"
                    value={display}
                    onChange={(e) => setDisplay(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                    Email address
                  </span>
                  <input
                    id="account-email"
                    name="account-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                    Password
                  </span>
                  <input
                    id="account-password"
                    name="account-password"
                    type="password"
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    loading={busy}
                    disabled={!email || password.length < 8}
                    onClick={() => run("signup")}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Create account
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={busy}
                    disabled={!email || password.length < 8}
                    onClick={() => run("login")}
                  >
                    <LogIn className="w-3.5 h-3.5" /> Sign in
                  </Button>
                </div>
              </div>
            </div>
          )}

          {note && (
            <p className="text-xs text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] rounded-xl p-3">
              {note}
            </p>
          )}
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-5 p-6 h-fit space-y-4">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>ACCOUNT SECURITY</span>
          </div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
            Security &amp; Workspace Checklist
          </h3>
          <ul className="text-xs text-zinc-600 dark:text-[#8A8F98] space-y-2.5 leading-relaxed">
            {[
              "Use a unique password of at least 8 characters.",
              "Never share your sign-in details or session tokens.",
              "Verify your email address when using Supabase Auth.",
              "Sign out on shared or public devices.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-zinc-500 dark:text-[#8A8F98] bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] rounded-xl p-3.5 leading-relaxed">
            Supabase Auth and PostgreSQL RLS schema are ready in{" "}
            <code className="font-mono">supabase/schema.sql</code> when you
            connect a live Supabase project.
          </p>
        </SurfaceCard>
      </div>
    </div>
  );
}
