import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeOnaDb } from "@/lib/store";
import {
  EnemOffering,
  FeeBearer,
  MarketplaceCurrency,
  PoWVisibility,
} from "@/lib/types";

const VALID_CURRENCIES: MarketplaceCurrency[] = ["USD", "EUR", "TZS", "KES"];
const VALID_BEARERS: FeeBearer[] = ["client", "creator", "split"];
const VALID_VISIBILITY: PoWVisibility[] = [
  "public_full",
  "nda_redacted",
  "private_token",
];

export async function GET(req: NextRequest) {
  const handle = req.nextUrl.searchParams.get("handle")?.toLowerCase();
  const slug = req.nextUrl.searchParams.get("slug")?.toLowerCase();
  const { db, user } = await getSessionContext(req);

  // Public 1-link offer lookup
  if (handle && slug) {
    const offering = db.offerings.find(
      (o) =>
        o.isActive &&
        o.creatorHandle.toLowerCase() === handle &&
        o.slug.toLowerCase() === slug
    );
    if (!offering) {
      return NextResponse.json({ error: "Offering not found." }, { status: 404 });
    }
    const recentPoW = db.powCards
      .filter(
        (p) =>
          p.creatorId === offering.creatorId &&
          (p.visibility === "public_full" || p.visibility === "nda_redacted")
      )
      .slice(0, 3);
    const creatorAccount = db.accounts.find((a) => a.id === offering.creatorId);
    return NextResponse.json({
      offering,
      recentPoW,
      creatorStats: {
        displayName: creatorAccount?.displayName || offering.creatorName,
        handle: offering.creatorHandle,
        trustTier: creatorAccount?.trustTier || "tier_0_new",
        verifiedCount: db.powCards.filter(
          (p) => p.creatorId === offering.creatorId
        ).length,
      },
    });
  }

  if (!user.signedIn) {
    return NextResponse.json({ offerings: [], signedIn: false });
  }

  return NextResponse.json({
    offerings: db.offerings.filter((o) => o.creatorId === user.id),
    signedIn: true,
    handle: user.handle,
  });
}

export async function POST(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await req.json();
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return NextResponse.json(
      { error: "Offering title is required." },
      { status: 400 }
    );
  }

  const priceMajor = Number(body.priceMajor);
  if (!Number.isFinite(priceMajor) || priceMajor <= 0) {
    return NextResponse.json(
      { error: "Price must be greater than zero." },
      { status: 400 }
    );
  }

  const currency: MarketplaceCurrency = VALID_CURRENCIES.includes(body.currency)
    ? body.currency
    : "USD";
  const feeBearer: FeeBearer = VALID_BEARERS.includes(body.feeBearer)
    ? body.feeBearer
    : "split";
  const defaultPowVisibility: PoWVisibility = VALID_VISIBILITY.includes(
    body.defaultPowVisibility
  )
    ? body.defaultPowVisibility
    : "public_full";

  const rawSlug =
    typeof body.slug === "string" && body.slug.trim() ? body.slug.trim() : title;
  const slug =
    rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || `offer-${Date.now()}`;

  const creatorHandle =
    user.handle ||
    user.email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();

  const scopeChecklist = Array.isArray(body.scopeChecklist)
    ? body.scopeChecklist
        .map((s: unknown) => String(s).trim())
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const offering: EnemOffering = {
    id: `off_${Date.now()}`,
    creatorId: user.id,
    creatorHandle,
    creatorName: user.displayName,
    slug,
    title: title.slice(0, 140),
    summary:
      typeof body.summary === "string"
        ? body.summary.trim().slice(0, 1200)
        : "",
    scopeChecklist,
    priceMinor: Math.round(priceMajor * 100),
    currency,
    turnaroundDays: Math.min(180, Math.max(1, Number(body.turnaroundDays) || 7)),
    revisionLimit: Math.min(20, Math.max(0, Number(body.revisionLimit) ?? 2)),
    feeBearer,
    defaultPowVisibility,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  db.offerings.unshift(offering);
  writeOnaDb(db);

  return NextResponse.json({
    offering,
    offerings: db.offerings.filter((o) => o.creatorId === user.id),
  });
}

export async function DELETE(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  db.offerings = db.offerings.filter(
    (o) => !(o.id === id && o.creatorId === user.id)
  );
  writeOnaDb(db);
  return NextResponse.json({
    offerings: db.offerings.filter((o) => o.creatorId === user.id),
  });
}
