import { NextResponse } from "next/server";
import { readEnemDb } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET() {
  const started = Date.now();
  const db = readEnemDb();
  const latencyMs = Math.max(1, Date.now() - started);
  const authMode = isSupabaseConfigured() ? "Supabase SSR" : "Local Scrypt";

  return NextResponse.json({
    status: "operational",
    timestamp: new Date().toISOString(),
    latencyMs,
    architecture: {
      authProvider: authMode,
      studios: "4 Categories",
      social: "Channels & Groups",
      marketplace: "Store & Bag",
      intelligence: "Research & Audit",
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
        id: "intelligence-engine",
        name: "ENEM Intelligence & Notes",
        status: "operational",
        detail: `${db.researchNotes.length} saved research notes`,
      },
      {
        id: "studios-pipeline",
        name: "ENEM Studios Pipeline",
        status: "operational",
        detail: "Live Streaming, Movies, Sports, Kids",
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
