import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeEnemDb } from "@/lib/store";
import {
  EnemBagOrder,
  EnemListing,
  MarketplaceCategory,
  MarketplaceCurrency,
} from "@/lib/types";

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
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { db, user } = await getSessionContext(req);

  if (body.action === "checkout") {
    if (!user.signedIn) {
      return NextResponse.json(
        { error: "Sign in to confirm your order." },
        { status: 401 }
      );
    }
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (!rawItems.length || rawItems.length > 50) {
      return NextResponse.json({ error: "Bag is empty." }, { status: 400 });
    }

    const verifiedItems: EnemBagOrder["items"] = [];
    for (const raw of rawItems) {
      if (!raw || typeof raw !== "object") continue;
      const itemObj = raw as Record<string, unknown>;
      const listingId = String(itemObj.listingId || "");
      const qty = Math.min(99, Math.max(1, Math.floor(Number(itemObj.qty) || 0)));
      const catalogItem = db.listings.find((l) => l.id === listingId && l.active);
      if (!catalogItem || qty < 1) {
        return NextResponse.json(
          { error: "One or more items in your bag are no longer available." },
          { status: 400 }
        );
      }
      verifiedItems.push({
        listingId: catalogItem.id,
        title: catalogItem.title,
        price: catalogItem.price,
        currency: catalogItem.currency,
        qty,
      });
    }

    const order: EnemBagOrder = {
      id: `ord_${Date.now()}`,
      userId: user.id,
      items: verifiedItems,
      createdAt: new Date().toISOString(),
    };
    db.orders.unshift(order);
    writeEnemDb(db);
    return NextResponse.json({ order, orders: db.orders });
  }

  if (!user.signedIn) {
    return NextResponse.json(
      { error: "Sign in to publish a listing." },
      { status: 401 }
    );
  }
  const titleStr = typeof body.title === "string" ? body.title.trim() : "";
  const numericPrice = Number(body.price);
  if (!titleStr || !Number.isFinite(numericPrice) || numericPrice < 0) {
    return NextResponse.json(
      { error: "Valid title and non-negative price are required." },
      { status: 400 }
    );
  }

  const descStr = typeof body.description === "string" ? body.description.trim() : "";
  const taglineStr = typeof body.tagline === "string" ? body.tagline.trim() : "";

  const newListing: EnemListing = {
    id: `mkt_${Date.now()}`,
    title: titleStr.slice(0, 120),
    tagline: taglineStr.slice(0, 120) || descStr.slice(0, 80),
    description: descStr.slice(0, 3000),
    price: numericPrice,
    currency: VALID_CURRENCIES.includes(body.currency as MarketplaceCurrency)
      ? (body.currency as MarketplaceCurrency)
      : "USD",
    category: VALID_CATEGORIES.includes(body.category as MarketplaceCategory)
      ? (body.category as MarketplaceCategory)
      : "Other",
    specs: Array.isArray(body.specs)
      ? body.specs.map((s) => String(s)).slice(0, 8)
      : [],
    featured: Boolean(body.featured),
    active: true,
    createdAt: new Date().toISOString(),
  };

  db.listings.unshift(newListing);
  writeEnemDb(db);
  return NextResponse.json({ listing: newListing, listings: db.listings });
}
