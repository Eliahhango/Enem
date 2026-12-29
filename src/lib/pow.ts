import crypto from "crypto";
import fs from "fs";
import path from "path";
import { resolveDataDir } from "./store";

interface PowKeyPair {
  keyId: string;
  publicKeyPem: string;
  privateKeyPem: string;
}

const globalForPow = globalThis as unknown as {
  __enemPowKeys?: PowKeyPair;
};

export function getOrCreatePowKeys(): PowKeyPair {
  if (globalForPow.__enemPowKeys) return globalForPow.__enemPowKeys;

  const keyPath = path.join(resolveDataDir(), "pow-keys.json");
  if (fs.existsSync(keyPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(keyPath, "utf-8")) as PowKeyPair;
      if (parsed.publicKeyPem && parsed.privateKeyPem && parsed.keyId) {
        globalForPow.__enemPowKeys = parsed;
        return parsed;
      }
    } catch {
      // regenerate below
    }
  }

  const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519", {
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const pair: PowKeyPair = {
    keyId: "enem-ed25519-v1",
    publicKeyPem: publicKey,
    privateKeyPem: privateKey,
  };
  globalForPow.__enemPowKeys = pair;

  try {
    fs.writeFileSync(keyPath, JSON.stringify(pair, null, 2), "utf-8");
  } catch {
    // in-memory fallback on read-only FS
  }
  return pair;
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf-8").digest("hex");
}

export function signCanonicalPayload(payload: Record<string, unknown>): {
  canonicalJson: string;
  payloadSha256: string;
  ed25519Signature: string;
  signingKeyId: string;
} {
  const keys = getOrCreatePowKeys();
  const sortedKeys = Object.keys(payload).sort();
  const ordered: Record<string, unknown> = {};
  for (const k of sortedKeys) ordered[k] = payload[k];

  const canonicalJson = JSON.stringify(ordered);
  const payloadSha256 = sha256Hex(canonicalJson);
  const signature = crypto
    .sign(null, Buffer.from(canonicalJson, "utf-8"), keys.privateKeyPem)
    .toString("base64");

  return {
    canonicalJson,
    payloadSha256,
    ed25519Signature: signature,
    signingKeyId: keys.keyId,
  };
}

export function verifyPoWSignature(
  payload: Record<string, unknown>,
  signatureBase64: string
): boolean {
  try {
    const keys = getOrCreatePowKeys();
    const sortedKeys = Object.keys(payload).sort();
    const ordered: Record<string, unknown> = {};
    for (const k of sortedKeys) ordered[k] = payload[k];
    const canonicalJson = JSON.stringify(ordered);
    return crypto.verify(
      null,
      Buffer.from(canonicalJson, "utf-8"),
      keys.publicKeyPem,
      Buffer.from(signatureBase64, "base64")
    );
  } catch {
    return false;
  }
}

export function formatAmountBand(
  amountMinor: number,
  currency: string
): string {
  const major = amountMinor / 100;
  if (currency === "TZS" || currency === "KES") {
    if (major < 250000) return `< 250k ${currency}`;
    if (major < 1000000) return `250k - 1M ${currency}`;
    return `1M+ ${currency}`;
  }
  const sym = currency === "EUR" ? "€" : "$";
  if (major < 500) return `< ${sym}500`;
  if (major < 1000) return `${sym}500 - ${sym}1,000`;
  if (major < 5000) return `${sym}1,000 - ${sym}5,000`;
  return `${sym}5,000+`;
}
