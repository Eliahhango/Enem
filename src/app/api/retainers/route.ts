import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { computeProtectionFee, postBalancedTransaction } from "@/lib/ledger";
import { writeOnaDb } from "@/lib/store";
import {
  EnemRetainer,
  MarketplaceCurrency,
  RetainerInterval,
  RetainerStatus,
} from "@/lib/types";

const VALID_CURRENCIES: MarketplaceCurrency[] = ["USD", "EUR", "TZS", "KES"];
const VALID_INTERVALS: RetainerInterval[] = ["biweekly", "monthly"];
const VALID_STATUSES: RetainerStatus[] = ["pending_setup", "active", "paused", "cancelled"];

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ retainers: [], signedIn: false });
  }
  return NextResponse.json({
    retainers: db.retainers.filter((r) => r.creatorId === user.id),
    signedIn: true,
  });
}

export async function POST(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const body = await req.json();
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const clientEmail =
    typeof body.clientEmail === "string" ? body.clientEmail.trim() : "";
  const amountMajor = Number(body.amountMajor);

  if (!title || !clientEmail || !clientEmail.includes("@")) {
    return NextResponse.json(
      { error: "Title and valid client email are required." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
    return NextResponse.json(
      { error: "Amount must be greater than zero." },
      { status: 400 }
    );
  }

  const currency: MarketplaceCurrency = VALID_CURRENCIES.includes(body.currency)
    ? body.currency
    : "USD";
  const billingInterval: RetainerInterval = VALID_INTERVALS.includes(
    body.billingInterval
  )
    ? body.billingInterval
    : "monthly";

  const days = billingInterval === "biweekly" ? 14 : 30;
  const retainer: EnemRetainer = {
    id: `ret_${Date.now()}`,
    creatorId: user.id,
    creatorHandle:
      user.handle ||
      user.email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase(),
    clientEmail,
    title: title.slice(0, 140),
    amountMinor: Math.round(amountMajor * 100),
    currency,
    billingInterval,
    cyclesCompleted: 0,
    platformFeeBps: 350,
    status: "active",
    nextBillingAt: new Date(Date.now() + days * 86400 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
  };

  db.retainers.unshift(retainer);
  writeOnaDb(db);
  return NextResponse.json({
    retainer,
    retainers: db.retainers.filter((r) => r.creatorId === user.id),
  });
}

export async function PATCH(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  const body = await req.json();
  const retainer = db.retainers.find(
    (r) => r.id === body.id && r.creatorId === user.id
  );
  if (!retainer) {
    return NextResponse.json({ error: "Retainer not found." }, { status: 404 });
  }

  if (body.action === "runCycle") {
    const nextCycle = retainer.cyclesCompleted + 1;
    // Loyalty fee drop: 3.5% (350 bps) -> 1.5% (150 bps) starting cycle #3
    const feeBps = nextCycle >= 3 ? 150 : 350;
    const { totalFeeMinor } = computeProtectionFee(
      retainer.amountMinor,
      retainer.currency,
      "creator",
      feeBps
    );
    const netMinor = retainer.amountMinor - totalFeeMinor;

    postBalancedTransaction(
      db,
      `retainer_${retainer.id}_c${nextCycle}`,
      "retainer_cycle",
      retainer.id,
      `Retainer cycle #${nextCycle}: ${retainer.title}`,
      [
        {
          accountCode: `psp_clearing:${retainer.currency}`,
          direction: "debit",
          amountMinor: retainer.amountMinor,
          currency: retainer.currency,
        },
        {
          accountCode: `creator_payable:${retainer.creatorId}:${retainer.currency}`,
          direction: "credit",
          amountMinor: netMinor,
          currency: retainer.currency,
        },
        {
          accountCode: `platform_fee_revenue:${retainer.currency}`,
          direction: "credit",
          amountMinor: totalFeeMinor,
          currency: retainer.currency,
        },
      ]
    );

    retainer.cyclesCompleted = nextCycle;
    retainer.platformFeeBps = feeBps;
    const days = retainer.billingInterval === "biweekly" ? 14 : 30;
    retainer.nextBillingAt = new Date(
      Date.now() + days * 86400 * 1000
    ).toISOString();
  } else if (VALID_STATUSES.includes(body.status)) {
    retainer.status = body.status;
  }

  writeOnaDb(db);
  return NextResponse.json({
    retainer,
    retainers: db.retainers.filter((r) => r.creatorId === user.id),
  });
}
