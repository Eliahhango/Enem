import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { verifyPoWSignature } from "@/lib/pow";
import { writeOnaDb } from "@/lib/store";
import { PoWVisibility } from "@/lib/types";

const VALID_VISIBILITY: PoWVisibility[] = [
  "public_full",
  "nda_redacted",
  "private_token",
];

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ powCards: [], signedIn: false });
  }
  const cards = db.powCards
    .filter((p) => p.creatorId === user.id)
    .map((p) => ({
      ...p,
      signatureValid: verifyPoWSignature(p.canonicalPayload, p.ed25519Signature),
    }));
  return NextResponse.json({ powCards: cards, signedIn: true });
}

export async function PATCH(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  const body = await req.json();
  const card = db.powCards.find(
    (p) => p.id === body.id && p.creatorId === user.id
  );
  if (!card) {
    return NextResponse.json({ error: "PoW card not found." }, { status: 404 });
  }
  if (VALID_VISIBILITY.includes(body.visibility)) {
    card.visibility = body.visibility;
  }
  writeOnaDb(db);
  return NextResponse.json({
    powCard: card,
    powCards: db.powCards.filter((p) => p.creatorId === user.id),
  });
}
