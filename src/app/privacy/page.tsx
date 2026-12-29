import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#111215] text-zinc-900 dark:text-[#EDEDEF] px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to ENEM</span>
        </Link>

        <header className="space-y-2 pb-6 border-b border-zinc-200 dark:border-white/[0.08]">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500">
            Legal &amp; Compliance
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-zinc-500">
            Last updated: December 29, 2026
          </p>
        </header>

        <div className="space-y-6 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              1. Information We Collect
            </h2>
            <p>
              We collect account registration details (name, email, role, handle), workspace records (1-link offerings, contracts, events, studio productions), and verification digests required to operate ENEM securely.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              2. Authentication &amp; Payment Data
            </h2>
            <p>
              Passwords are never stored in plaintext. When Supabase Auth is enabled, authentication and session tokens are managed via encrypted HTTP-only cookies. Card numbers and sensitive banking credentials are handled directly by licensed payment providers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              3. NDA-Redacted Proof-of-Work Privacy
            </h2>
            <p>
              When a Proof-of-Work card is set to NDA Redacted or Private Token, client names and confidential deliverable files are excluded from public verification responses.
            </p>
          </section>
        </div>

        <footer className="pt-6 border-t border-zinc-200 dark:border-white/[0.08] flex items-center justify-between text-xs text-zinc-500">
          <Link href="/terms" className="hover:underline">
            Terms of Service →
          </Link>
          <Link href="/signup" className="hover:underline">
            Create Account
          </Link>
        </footer>
      </div>
    </div>
  );
}
