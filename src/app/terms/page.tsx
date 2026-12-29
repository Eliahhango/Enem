import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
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
            Terms of Service
          </h1>
          <p className="text-xs text-zinc-500">
            Last updated: December 29, 2026
          </p>
        </header>

        <div className="space-y-6 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              1. Platform Role &amp; Milestone Payment Protection
            </h2>
            <p>
              ENEM provides software workflows for 1-link service offerings, milestone delivery tracking, cryptographic Proof-of-Work records, and repeat retainers. Payment processing and held-funds settlement are executed through licensed payment partners rather than ENEM acting as a bank or money transmitter.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              2. Delivery Approval &amp; Auto-Release Timer
            </h2>
            <p>
              When a creator submits a SHA-256 hashed delivery on a funded milestone, the client may approve and release funds, request a revision within the contract limit, or open a structured dispute. If no action is taken within the agreed review window (default 7 calendar days), the milestone may auto-approve according to contract terms.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              3. Cryptographic Proof-of-Work Cards
            </h2>
            <p>
              Approved milestones generate an Ed25519-signed Proof-of-Work record. Creators and clients control visibility tiers (Public Full, NDA Redacted, or Private Token) and must not upload unlawful or infringing material.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
              4. Account Security &amp; Acceptable Use
            </h2>
            <p>
              You are responsible for maintaining the confidentiality of your credentials and for all activity under your account. Self-dealing, fraudulent chargebacks, or synthetic Proof-of-Work farming result in immediate suspension.
            </p>
          </section>
        </div>

        <footer className="pt-6 border-t border-zinc-200 dark:border-white/[0.08] flex items-center justify-between text-xs text-zinc-500">
          <Link href="/privacy" className="hover:underline">
            Privacy Policy →
          </Link>
          <Link href="/signup" className="hover:underline">
            Create Account
          </Link>
        </footer>
      </div>
    </div>
  );
}
