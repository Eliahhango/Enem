import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { computeProtectionFee, postBalancedTransaction } from "@/lib/ledger";
import {
  formatAmountBand,
  sha256Hex,
  signCanonicalPayload,
} from "@/lib/pow";
import { readOnaDb, writeOnaDb } from "@/lib/store";
import {
  EnemContract,
  EnemPoWCard,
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
  const token = req.nextUrl.searchParams.get("token");
  if (token) {
    const db = readOnaDb();
    const contract = db.contracts.find((c) => c.checkoutToken === token);
    if (!contract) {
      return NextResponse.json({ error: "Contract not found." }, { status: 404 });
    }
    const powCards = db.powCards.filter((p) => p.contractId === contract.id);
    return NextResponse.json({ contract, powCards });
  }

  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ contracts: [], signedIn: false });
  }
  return NextResponse.json({
    contracts: db.contracts.filter((c) => c.creatorId === user.id),
    signedIn: true,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Public client initiation from 1-link offering (no client login required)
  if (body.action === "startFromOffering") {
    const db = readOnaDb();
    const offering = db.offerings.find(
      (o) => o.id === body.offeringId && o.isActive
    );
    if (!offering) {
      return NextResponse.json({ error: "Offering not found." }, { status: 404 });
    }
    const clientEmail =
      typeof body.clientEmail === "string" ? body.clientEmail.trim() : "";
    if (!clientEmail || !clientEmail.includes("@")) {
      return NextResponse.json(
        { error: "Valid client email is required." },
        { status: 400 }
      );
    }

    const { totalFeeMinor } = computeProtectionFee(
      offering.priceMinor,
      offering.currency,
      offering.feeBearer
    );
    const contractId = `ctr_${Date.now()}`;
    const milestoneId = `ms_${Date.now()}`;
    const checkoutToken = `tok_${crypto.randomBytes(12).toString("hex")}`;

    const contract: EnemContract = {
      id: contractId,
      contractCode: `ENEM-${new Date().getFullYear()}-${String(
        Math.floor(100000 + Math.random() * 899999)
      )}`,
      offeringId: offering.id,
      creatorId: offering.creatorId,
      creatorHandle: offering.creatorHandle,
      creatorName: offering.creatorName,
      clientEmail,
      clientCompany:
        typeof body.clientCompany === "string"
          ? body.clientCompany.trim().slice(0, 120)
          : undefined,
      title: offering.title,
      category: "Productized Service",
      currency: offering.currency,
      totalAmountMinor: offering.priceMinor,
      feeBearer: offering.feeBearer,
      powVisibility: offering.defaultPowVisibility,
      autoReleaseDays: 7,
      checkoutToken,
      milestones: [
        {
          id: milestoneId,
          sequenceNo: 1,
          title: `Milestone 1 — ${offering.title}`,
          amountMinor: offering.priceMinor,
          platformFeeMinor: totalFeeMinor,
          currency: offering.currency,
          status: "pending_funding",
          revisionsUsed: 0,
          revisionLimit: offering.revisionLimit,
          deliveries: [],
        },
      ],
      createdAt: new Date().toISOString(),
    };

    db.contracts.unshift(contract);
    writeOnaDb(db);
    return NextResponse.json({ contract });
  }

  // Authenticated creator creating a custom contract
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const clientEmail =
    typeof body.clientEmail === "string" ? body.clientEmail.trim() : "";
  const amountMajor = Number(body.amountMajor);

  if (!title || !clientEmail || !clientEmail.includes("@")) {
    return NextResponse.json(
      { error: "Contract title and valid client email are required." },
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
  const feeBearer: FeeBearer = VALID_BEARERS.includes(body.feeBearer)
    ? body.feeBearer
    : "split";
  const powVisibility: PoWVisibility = VALID_VISIBILITY.includes(
    body.powVisibility
  )
    ? body.powVisibility
    : "public_full";

  const amountMinor = Math.round(amountMajor * 100);
  const { totalFeeMinor } = computeProtectionFee(amountMinor, currency, feeBearer);

  const contract: EnemContract = {
    id: `ctr_${Date.now()}`,
    contractCode: `ENEM-${new Date().getFullYear()}-${String(
      Math.floor(100000 + Math.random() * 899999)
    )}`,
    creatorId: user.id,
    creatorHandle:
      user.handle ||
      user.email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase(),
    creatorName: user.displayName,
    clientEmail,
    clientCompany:
      typeof body.clientCompany === "string"
        ? body.clientCompany.trim().slice(0, 120)
        : undefined,
    title: title.slice(0, 140),
    category:
      typeof body.category === "string" && body.category.trim()
        ? body.category.trim().slice(0, 60)
        : "Custom Engagement",
    currency,
    totalAmountMinor: amountMinor,
    feeBearer,
    powVisibility,
    autoReleaseDays: 7,
    checkoutToken: `tok_${crypto.randomBytes(12).toString("hex")}`,
    milestones: [
      {
        id: `ms_${Date.now()}`,
        sequenceNo: 1,
        title: `Milestone 1 — ${title.slice(0, 100)}`,
        amountMinor,
        platformFeeMinor: totalFeeMinor,
        currency,
        status: "pending_funding",
        revisionsUsed: 0,
        revisionLimit: Math.min(10, Math.max(0, Number(body.revisionLimit) ?? 2)),
        deliveries: [],
      },
    ],
    createdAt: new Date().toISOString(),
  };

  db.contracts.unshift(contract);
  writeOnaDb(db);
  return NextResponse.json({
    contract,
    contracts: db.contracts.filter((c) => c.creatorId === user.id),
  });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const db = readOnaDb();

  const contract = db.contracts.find(
    (c) => c.id === body.contractId || c.checkoutToken === body.checkoutToken
  );
  if (!contract) {
    return NextResponse.json({ error: "Contract not found." }, { status: 404 });
  }

  const milestone =
    contract.milestones.find((m) => m.id === body.milestoneId) ||
    contract.milestones[0];
  if (!milestone) {
    return NextResponse.json({ error: "Milestone not found." }, { status: 404 });
  }

  const action = body.action as string;

  // 1. Client funds milestone -> HELD state + balanced double-entry ledger
  if (action === "fund") {
    if (milestone.status !== "pending_funding") {
      return NextResponse.json(
        { error: "Milestone is already funded." },
        { status: 400 }
      );
    }
    const { clientFeeMinor } = computeProtectionFee(
      milestone.amountMinor,
      milestone.currency,
      contract.feeBearer
    );
    const totalCaptured = milestone.amountMinor + clientFeeMinor;
    milestone.status = "funded_held";
    milestone.fundedAt = new Date().toISOString();

    postBalancedTransaction(
      db,
      `fund_${milestone.id}`,
      "milestone_fund",
      milestone.id,
      `Client funded ${contract.contractCode} (${milestone.title})`,
      [
        {
          accountCode: `psp_clearing:${milestone.currency}`,
          direction: "debit",
          amountMinor: totalCaptured,
          currency: milestone.currency,
        },
        {
          accountCode: `escrow_held:${contract.creatorId}:${milestone.currency}`,
          direction: "credit",
          amountMinor: totalCaptured,
          currency: milestone.currency,
        },
      ]
    );

    writeOnaDb(db);
    return NextResponse.json({ contract });
  }

  // 2. Creator submits delivery (requires creator session)
  if (action === "deliver") {
    const { user } = await getSessionContext(req);
    if (!user.signedIn || user.id !== contract.creatorId) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    if (
      milestone.status !== "funded_held" &&
      milestone.status !== "revision_requested"
    ) {
      return NextResponse.json(
        { error: "Milestone must be funded before submitting delivery." },
        { status: 400 }
      );
    }
    const deliveryNote =
      typeof body.deliveryNote === "string" ? body.deliveryNote.trim() : "";
    if (!deliveryNote) {
      return NextResponse.json(
        { error: "Delivery note is required." },
        { status: 400 }
      );
    }

    const externalUrl =
      typeof body.externalUrl === "string" ? body.externalUrl.trim() : undefined;
    const bundleSha256 = sha256Hex(
      `${milestone.id}|${deliveryNote}|${externalUrl || ""}|${Date.now()}`
    );

    milestone.deliveries.unshift({
      id: `del_${Date.now()}`,
      versionNo: milestone.deliveries.length + 1,
      deliveryNote: deliveryNote.slice(0, 2000),
      externalUrl,
      bundleSha256,
      createdAt: new Date().toISOString(),
    });
    milestone.status = "delivered";
    milestone.deliveredAt = new Date().toISOString();
    milestone.autoReleaseAt = new Date(
      Date.now() + contract.autoReleaseDays * 86400 * 1000
    ).toISOString();

    writeOnaDb(db);
    return NextResponse.json({
      contract,
      contracts: db.contracts.filter((c) => c.creatorId === user.id),
    });
  }

  // 3. Client requests revision
  if (action === "requestRevision") {
    if (milestone.status !== "delivered") {
      return NextResponse.json(
        { error: "Delivery must be submitted before requesting a revision." },
        { status: 400 }
      );
    }
    if (milestone.revisionsUsed >= milestone.revisionLimit) {
      return NextResponse.json(
        { error: "Revision limit reached for this milestone." },
        { status: 400 }
      );
    }
    milestone.revisionsUsed += 1;
    milestone.status = "revision_requested";
    writeOnaDb(db);
    return NextResponse.json({ contract });
  }

  // 4. Client approves delivery -> releases funds + posts balanced ledger + mints signed Ed25519 PoW card
  if (action === "approve") {
    if (
      milestone.status !== "delivered" &&
      milestone.status !== "funded_held"
    ) {
      return NextResponse.json(
        { error: "Milestone cannot be approved in its current state." },
        { status: 400 }
      );
    }
    const { totalFeeMinor, clientFeeMinor } = computeProtectionFee(
      milestone.amountMinor,
      milestone.currency,
      contract.feeBearer
    );
    const totalHeld = milestone.amountMinor + clientFeeMinor;
    const creatorNetMinor = totalHeld - totalFeeMinor;

    milestone.status = "approved";
    milestone.approvedAt = new Date().toISOString();

    postBalancedTransaction(
      db,
      `release_${milestone.id}`,
      "milestone_release",
      milestone.id,
      `Approved & released ${contract.contractCode} (${milestone.title})`,
      [
        {
          accountCode: `escrow_held:${contract.creatorId}:${milestone.currency}`,
          direction: "debit",
          amountMinor: totalHeld,
          currency: milestone.currency,
        },
        {
          accountCode: `creator_payable:${contract.creatorId}:${milestone.currency}`,
          direction: "credit",
          amountMinor: creatorNetMinor,
          currency: milestone.currency,
        },
        {
          accountCode: `platform_fee_revenue:${milestone.currency}`,
          direction: "credit",
          amountMinor: totalFeeMinor,
          currency: milestone.currency,
        },
      ]
    );

    const visibility: PoWVisibility = VALID_VISIBILITY.includes(body.visibility)
      ? body.visibility
      : contract.powVisibility;
    const powCode = `POW-${new Date().getFullYear()}-${String(
      Math.floor(100000 + Math.random() * 899999)
    )}`;
    const amountBand = formatAmountBand(
      milestone.amountMinor,
      milestone.currency
    );
    const approvedAt = milestone.approvedAt;
    const latestDelivery = milestone.deliveries[0];

    const canonicalPayload: Record<string, unknown> = {
      pow_code: powCode,
      creator_id: contract.creatorId,
      contract_id: contract.id,
      milestone_id: milestone.id,
      deliverable_sha256: latestDelivery?.bundleSha256 || sha256Hex(milestone.id),
      amount_band: amountBand,
      on_time: true,
      approved_at: approvedAt,
      approval_type: "CLIENT_EXPLICIT",
    };

    const { payloadSha256, ed25519Signature, signingKeyId } =
      signCanonicalPayload(canonicalPayload);

    const powCard: EnemPoWCard = {
      id: `pow_${Date.now()}`,
      powCode,
      creatorId: contract.creatorId,
      creatorHandle: contract.creatorHandle,
      creatorName: contract.creatorName,
      contractId: contract.id,
      milestoneId: milestone.id,
      visibility,
      title: contract.title,
      category: contract.category,
      amountBand,
      onTimeDelivered: true,
      clientDisplayName:
        visibility === "public_full"
          ? contract.clientCompany || contract.clientEmail.split("@")[1]
          : undefined,
      clientDomainBadge: `Verified Client · ${
        contract.clientEmail.split("@")[1] || "domain"
      }`,
      clientEndorsement:
        typeof body.endorsement === "string" && body.endorsement.trim()
          ? body.endorsement.trim().slice(0, 300)
          : undefined,
      canonicalPayload,
      payloadSha256,
      ed25519Signature,
      signingKeyId,
      privateShareToken: crypto.randomBytes(12).toString("hex"),
      mintedAt: approvedAt,
    };

    db.powCards.unshift(powCard);

    // Upgrade creator trust tier if >= 3 verified deliveries
    const creatorAccount = db.accounts.find((a) => a.id === contract.creatorId);
    const totalPoWs = db.powCards.filter(
      (p) => p.creatorId === contract.creatorId
    ).length;
    if (creatorAccount && totalPoWs >= 3) {
      creatorAccount.trustTier = "tier_1_verified";
    }

    writeOnaDb(db);
    return NextResponse.json({ contract, powCard });
  }

  // 5. Client opens dispute
  if (action === "dispute") {
    milestone.status = "disputed";
    milestone.disputeReason =
      typeof body.reason === "string" && body.reason.trim()
        ? body.reason.trim().slice(0, 500)
        : "Scope review requested";
    writeOnaDb(db);
    return NextResponse.json({ contract });
  }

  return NextResponse.json({ error: "Unknown contract action." }, { status: 400 });
}
