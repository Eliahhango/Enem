import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeOnaDb } from "@/lib/store";
import { MarketplaceCategory, MarketplaceCurrency, OnaListing } from "@/lib/types";

const VALID_CATEGORIES: MarketplaceCategory[] = [
  "Agriculture",
  "Digital",
  "Education",
  "Creative services",
  "Technology",
  "Other",
];

const VALID_CURRENCIES: MarketplaceCurrency[] = ["USD", "EUR", "TZS", "KES"];

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  return NextResponse.json({
    listings: db.listings.filter((l) => l.active),
    orders: user.signedIn
      ? db.orders.filter((o) => !o.userId || o.userId === user.id)
      : [],
    signedIn: user.signedIn,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { db, user } = await getSessionContext(req);

  if (body.action === "checkout") {
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) {
      return NextResponse.json({ error: "Bag is empty." }, { status: 400 });
    }
    const order = {
      id: `ord_${Date.now()}`,
      userId: user.signedIn ? user.id : undefined,
      items,
      createdAt: new Date().toISOString(),
    };
    db.orders.unshift(order);
    writeOnaDb(db);
    return NextResponse.json({ order, orders: db.orders });
  }

  if (!user.signedIn) {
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
    tagline:
      (body.tagline || "").trim().slice(0, 120) ||
      (body.description || "").trim().slice(0, 80),
    description: (body.description || "").trim().slice(0, 3000),
    price: Number(body.price) || 0,
    currency: VALID_CURRENCIES.includes(body.currency) ? body.currency : "USD",
    category: VALID_CATEGORIES.includes(body.category)
      ? body.category
      : "Other",
    specs: Array.isArray(body.specs) ? body.specs : [],
    featured: Boolean(body.featured),
    active: true,
    createdAt: new Date().toISOString(),
  };

  db.listings.unshift(newListing);
  writeOnaDb(db);
  return NextResponse.json({ listing: newListing, listings: db.listings });
}
