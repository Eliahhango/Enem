import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { MarketplaceCurrency } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { db, user } = await getSessionContext(req);
  if (!user.signedIn) {
    return NextResponse.json({ balances: {}, transactions: [], signedIn: false });
  }

  const heldPrefix = `escrow_held:${user.id}:`;
  const payablePrefix = `creator_payable:${user.id}:`;

  const balances: Record<
    string,
    { currency: MarketplaceCurrency; heldMinor: number; payableMinor: number }
  > = {};

  for (const entry of db.ledgerEntries) {
    if (entry.accountCode.startsWith(heldPrefix)) {
      if (!balances[entry.currency]) {
        balances[entry.currency] = {
          currency: entry.currency,
          heldMinor: 0,
          payableMinor: 0,
        };
      }
      balances[entry.currency].heldMinor +=
        entry.direction === "credit" ? entry.amountMinor : -entry.amountMinor;
    } else if (entry.accountCode.startsWith(payablePrefix)) {
      if (!balances[entry.currency]) {
        balances[entry.currency] = {
          currency: entry.currency,
          heldMinor: 0,
          payableMinor: 0,
        };
      }
      balances[entry.currency].payableMinor +=
        entry.direction === "credit" ? entry.amountMinor : -entry.amountMinor;
    }
  }

  const userTxIds = new Set(
    db.ledgerEntries
      .filter(
        (e) =>
          e.accountCode.startsWith(heldPrefix) ||
          e.accountCode.startsWith(payablePrefix)
      )
      .map((e) => e.transactionId)
  );

  const transactions = db.ledgerTransactions
    .filter((t) => userTxIds.has(t.id))
    .slice(0, 20)
    .map((t) => ({
      ...t,
      entries: db.ledgerEntries.filter((e) => e.transactionId === t.id),
    }));

  return NextResponse.json({
    balances: Object.values(balances),
    transactions,
    signedIn: true,
  });
}
