import { NextRequest, NextResponse } from "next/server";
import { verifyPoWSignature } from "@/lib/pow";
import { readOnaDb } from "@/lib/store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const token = req.nextUrl.searchParams.get("token");
  const db = readOnaDb();

  const card = db.powCards.find(
    (p) => p.powCode.toLowerCase() === code.toLowerCase()
  );
  if (!card) {
    return NextResponse.json(
      { error: "Proof-of-Work record not found." },
      { status: 404 }
    );
  }

  if (
    card.visibility === "private_token" &&
    token !== card.privateShareToken
  ) {
    return NextResponse.json(
      { error: "This Proof-of-Work card is private and requires a valid token." },
      { status: 403 }
    );
  }

  const signatureValid = verifyPoWSignature(
    card.canonicalPayload,
    card.ed25519Signature
  );

  return NextResponse.json({
    powCode: card.powCode,
    verified: signatureValid,
    visibility: card.visibility,
    creatorHandle: card.creatorHandle,
    creatorName: card.creatorName,
    title: card.visibility === "nda_redacted" ? "Confidential Delivery (NDA)" : card.title,
    category: card.category,
    amountBand: card.amountBand,
    onTimeDelivered: card.onTimeDelivered,
    clientDisplayName:
      card.visibility === "public_full" ? card.clientDisplayName : undefined,
    clientDomainBadge: card.clientDomainBadge,
    clientEndorsement: card.clientEndorsement,
    payloadSha256: card.payloadSha256,
    ed25519Signature: card.ed25519Signature,
    signingKeyId: card.signingKeyId,
    canonicalPayload: card.canonicalPayload,
    mintedAt: card.mintedAt,
  });
}
