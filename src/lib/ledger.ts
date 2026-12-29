import {
  EnemLedgerEntry,
  EnemLedgerTransaction,
  FeeBearer,
  MarketplaceCurrency,
  OnaDatabase,
} from "./types";

export interface LedgerEntryInput {
  accountCode: string;
  direction: "debit" | "credit";
  amountMinor: number;
  currency: MarketplaceCurrency;
}

/**
 * Computes ENEM Protection Fee (default 3.5% = 350 bps, capped at $75 for USD/EUR).
 */
export function computeProtectionFee(
  amountMinor: number,
  currency: MarketplaceCurrency,
  feeBearer: FeeBearer,
  feeBps = 350
): {
  totalFeeMinor: number;
  clientFeeMinor: number;
  creatorFeeMinor: number;
} {
  let raw = Math.round((amountMinor * feeBps) / 10000);
  if ((currency === "USD" || currency === "EUR") && raw > 7500) {
    raw = 7500;
  }
  if (feeBearer === "client") {
    return { totalFeeMinor: raw, clientFeeMinor: raw, creatorFeeMinor: 0 };
  }
  if (feeBearer === "creator") {
    return { totalFeeMinor: raw, clientFeeMinor: 0, creatorFeeMinor: raw };
  }
  const clientHalf = Math.ceil(raw / 2);
  return {
    totalFeeMinor: raw,
    clientFeeMinor: clientHalf,
    creatorFeeMinor: raw - clientHalf,
  };
}

/**
 * Posts an idempotent, strictly balanced double-entry transaction.
 */
export function postBalancedTransaction(
  db: OnaDatabase,
  idempotencyKey: string,
  referenceType: string,
  referenceId: string,
  description: string,
  entries: LedgerEntryInput[]
): EnemLedgerTransaction {
  const existing = db.ledgerTransactions.find(
    (t) => t.idempotencyKey === idempotencyKey
  );
  if (existing) return existing;

  let debitSum = 0;
  let creditSum = 0;
  for (const e of entries) {
    if (e.amountMinor <= 0) {
      throw new Error("Ledger entry amount must be positive.");
    }
    if (e.direction === "debit") debitSum += e.amountMinor;
    else creditSum += e.amountMinor;
  }
  if (debitSum !== creditSum) {
    throw new Error(
      `Unbalanced ledger transaction (${debitSum} debits vs ${creditSum} credits).`
    );
  }

  const now = new Date().toISOString();
  const tx: EnemLedgerTransaction = {
    id: `ltx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    idempotencyKey,
    referenceType,
    referenceId,
    description,
    createdAt: now,
  };
  db.ledgerTransactions.unshift(tx);

  for (const e of entries) {
    const entry: EnemLedgerEntry = {
      id: `len_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      transactionId: tx.id,
      accountCode: e.accountCode,
      direction: e.direction,
      amountMinor: e.amountMinor,
      currency: e.currency,
      createdAt: now,
    };
    db.ledgerEntries.unshift(entry);
  }

  return tx;
}

export function formatMoneyMinor(
  amountMinor: number,
  currency: MarketplaceCurrency
): string {
  const major = amountMinor / 100;
  if (currency === "TZS" || currency === "KES") {
    return `${currency} ${Math.round(major).toLocaleString()}`;
  }
  const sym = currency === "EUR" ? "€" : "$";
  return `${sym}${major.toLocaleString(undefined, {
    minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
