"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, LogOut, ShieldCheck, UserCircle2, UserPlus } from "lucide-react";
import { SectionHeader, SurfaceCard } from "@/components/ui/Card";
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
    <div className="space-y-6">
      <SectionHeader
        eyebrow="YOUR ENEM IDENTITY"
        title="Account"
        subtitle="Use one account to access your connected ENEM modules."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard className="lg:col-span-7 p-6 space-y-5">
          <div className="w-10 h-10 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <UserCircle2 className="w-5 h-5" />
          </div>

          {current ? (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  You&apos;re signed in.
                </h2>
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98] mt-1">Your account</p>
                <strong className="text-sm font-mono font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  {current}
                </strong>
              </div>
              <p className="text-xs text-zinc-600 dark:text-[#8A8F98] bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] rounded-xl p-3.5 leading-relaxed">
                Your Social posts and Studio projects are associated with this
                account. Marketplace listings are published under your seller
                account.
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
              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-[#EDEDEF]">
                  Join ENEM or sign in.
                </h2>
                <p className="text-xs text-zinc-500 dark:text-[#8A8F98] mt-1 leading-relaxed">
                  Create your account to publish posts, manage projects and list
                  products or services.
                </p>
              </div>

              <div className="space-y-3.5">
                <label className="block">
                  <span className="block text-xs font-medium text-zinc-600 dark:text-[#8A8F98] mb-1">
                    Display name (for new accounts)
                  </span>
                  <input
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
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#17181E] text-zinc-900 dark:text-[#EDEDEF] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    loading={busy}
                    disabled={!email || password.length < 6}
                    onClick={() => run("signup")}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Create account
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={busy}
                    disabled={!email || password.length < 6}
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

        <SurfaceCard className="lg:col-span-5 p-5 h-fit space-y-3">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-[#63666F]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>ACCOUNT SECURITY</span>
          </div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#EDEDEF]">
            Keep your account secure.
          </h3>
          <ul className="text-xs text-zinc-600 dark:text-[#8A8F98] space-y-2 list-disc pl-4 leading-relaxed">
            <li>Use a unique password.</li>
            <li>Never share your sign-in details.</li>
            <li>Confirm your email address.</li>
            <li>Sign out on shared devices.</li>
          </ul>
          <p className="text-[11px] text-zinc-500 dark:text-[#8A8F98] bg-zinc-50 dark:bg-[#0B0C0F] border border-zinc-200/80 dark:border-white/[0.06] rounded-xl p-3 leading-relaxed">
            Supabase Auth and PostgreSQL RLS schema are ready in{" "}
            <code className="font-mono">supabase/schema.sql</code> when you
            connect a live Supabase project.
          </p>
        </SurfaceCard>
      </div>
    </div>
  );
}
