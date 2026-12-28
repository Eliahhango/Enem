import { NextRequest, NextResponse } from "next/server";
import { readOnaDb, writeOnaDb } from "@/lib/store";
import { MarketplaceCategory, MarketplaceCurrency, OnaListing } from "@/lib/types";

const VALID_CATEGORIES: MarketplaceCategory[] = [
  "Agriculture",
  "Digital",
  "Education",
  "Creative services",
  "Technology",
  "Other",
];

const VALID_CURRENCIES: MarketplaceCurrency[] = ["TZS", "USD", "KES", "EUR"];

export async function GET() {
  const db = readOnaDb();
  return NextResponse.json({
    listings: db.listings.filter((l) => l.active),
    signedIn: db.user.signedIn,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = readOnaDb();
  if (!db.user.signedIn) {
    return NextResponse.json(
      { error: "Sign in to publish a listing." },
      { status: 401 }
    );
  }
  if (!body.title?.trim() || Number(body.price) < 0) {
    return NextResponse.json(
      { error: "Valid title and non-negative price are required." },
      { status: 400 }
    );
  }

  const newListing: OnaListing = {
    id: `mkt_${Date.now()}`,
    title: body.title.trim().slice(0, 120),
    description: (body.description || "").trim().slice(0, 3000),
    price: Number(body.price) || 0,
    currency: VALID_CURRENCIES.includes(body.currency) ? body.currency : "TZS",
    category: VALID_CATEGORIES.includes(body.category)
      ? body.category
      : "Other",
    active: true,
    createdAt: new Date().toISOString(),
  };

  db.listings.unshift(newListing);
  writeOnaDb(db);
  return NextResponse.json({ listing: newListing, listings: db.listings });
}
