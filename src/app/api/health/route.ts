import { NextResponse } from "next/server";
import { readOnaDb } from "@/lib/store";

export async function GET() {
  const started = Date.now();
  const db = readOnaDb();
  const latencyMs = Math.max(1, Date.now() - started);

  return NextResponse.json({
    status: "operational",
    timestamp: new Date().toISOString(),
    latencyMs,
    metrics: {
      accounts: db.accounts.length,
      events: db.events.length,
      studios: db.projects.length,
      channels: db.chats.length,
      listings: db.listings.filter((l) => l.active).length,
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
        detail: `${db.accounts.length} registered workspace accounts`,
      },
      {
        id: "events-engine",
        name: "Event Creation & Monitoring",
        status: "operational",
        detail: `${db.events.length} tracked user events`,
      },
      {
        id: "studios-pipeline",
        name: "ENEM Studios Pipeline",
        status: "operational",
        detail: "Live Streaming, Movies, Sports, Kids",
      },
      {
        id: "social-messaging",
        name: "Social Messaging & Media",
        status: "operational",
        detail: `${db.chats.length} active channels & groups`,
      },
      {
        id: "marketplace-store",
        name: "ENEM Marketplace & Checkout",
        status: "operational",
        detail: `${db.listings.filter((l) => l.active).length} active listings`,
      },
    ],
  });
}
