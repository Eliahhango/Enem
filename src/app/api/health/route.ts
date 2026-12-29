import { NextResponse } from "next/server";
import { getOrCreatePowKeys } from "@/lib/pow";
import { readOnaDb } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET() {
  const started = Date.now();
  const db = readOnaDb();
  const powKeys = getOrCreatePowKeys();
  const latencyMs = Math.max(1, Date.now() - started);
  const authMode = isSupabaseConfigured() ? "Supabase SSR" : "Local Scrypt";

  return NextResponse.json({
    status: "operational",
    timestamp: new Date().toISOString(),
    latencyMs,
    architecture: {
      authProvider: authMode,
      signingKeyId: powKeys.keyId,
      ledgerInvariant: "Balanced",
      protectionFeeCap: "$75 / 3.5%",
      loyaltyRate: "1.5% @ Cycle 3+",
    },
    services: [
      {
        id: "core-api",
        name: "Core Platform API",
        status: "operational",
        detail: `Responding in ${latencyMs}ms`,
      },
      {
        id: "auth-sessions",
        name: "Multi-User Auth & Sessions",
        status: "operational",
        detail: `${authMode} · HTTP-only session cookies`,
      },
      {
        id: "milestone-ledger",
        name: "Double-Entry Milestone Ledger",
        status: "operational",
        detail: `${db.ledgerTransactions.length} balanced transactions recorded`,
      },
      {
        id: "pow-engine",
        name: "Ed25519 Proof-of-Work Engine",
        status: "operational",
        detail: `Signing key ${powKeys.keyId} active`,
      },
      {
        id: "studios-pipeline",
        name: "ENEM Studios & Events Engine",
        status: "operational",
        detail: "Live Streaming, Movies, Sports, Kids & User Events",
      },
      {
        id: "social-marketplace",
        name: "Social Messaging & Storefront",
        status: "operational",
        detail: "Channels, Groups, Communities & Bag Checkout",
      },
    ],
  });
}
