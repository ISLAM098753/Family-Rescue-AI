import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { db } from "@/db";
import { rescueAudit, rescueContacts, rescueEvidence, rescueIncidents, rescueLocations, rescueMessages } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";

function persistentKey(name: string, envName: string): Buffer {
  const configured = process.env[envName];
  if (configured) {
    const key = Buffer.from(configured, "base64");
    if (key.length !== 32) throw new Error(`${envName} must be base64-encoded 32 bytes`);
    return key;
  }
  const directory = path.join(process.cwd(), ".data");
  const file = path.join(directory, name);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (existsSync(file)) return readFileSync(file);
  const key = randomBytes(32);
  writeFileSync(file, key, { mode: 0o600 });
  chmodSync(file, 0o600);
  return key;
}
export const signingKey = () => persistentKey("rescue-signing.key", "RESCUE_SIGNING_KEY");
export const evidenceKey = () => persistentKey("rescue-evidence.key", "RESCUE_EVIDENCE_KEY");
export const sha256 = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");
export const sign = (payload: string) => createHmac("sha256", signingKey()).update(payload).digest("hex");
const equalHex = (a: string, b: string) => {
  if (!/^[a-f0-9]+$/i.test(a) || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
};

export function makeAcknowledgement(message: { id: string; nonce: string }, receiver = "rescue-operations") {
  const body = `ack;id=${message.id};nonce=${message.nonce};receiver=${receiver}`;
  return `${body};signature=${sign(body)}`;
}
export function verifyAcknowledgement(ack: string, message: { id: string; nonce: string }) {
  const index = ack.lastIndexOf(";signature=");
  if (index < 0 || !ack.startsWith("ack;")) return false;
  const body = ack.slice(0, index), signature = ack.slice(index + 11);
  const fields = new Map(body.split(";").map((part) => {
    const split = part.indexOf("="); return [part.slice(0, split), part.slice(split + 1)];
  }));
  return fields.get("id") === message.id && fields.get("nonce") === message.nonce && equalHex(signature, sign(body));
}

export function sealEvidence(input: { incidentId: string; plaintext: Buffer; previousHash: string }) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", evidenceKey(), iv);
  cipher.setAAD(Buffer.from(`${input.incidentId}|${input.previousHash}`));
  const ciphertext = Buffer.concat([cipher.update(input.plaintext), cipher.final(), cipher.getAuthTag()]);
  const plaintextSha256 = sha256(input.plaintext);
  const chainHash = sha256(`${input.previousHash}|${input.incidentId}|${plaintextSha256}|${sha256(ciphertext)}`);
  return { iv: iv.toString("base64"), ciphertext: ciphertext.toString("base64"), plaintextSha256, chainHash };
}
export function verifyEvidenceChain(records: Array<typeof rescueEvidence.$inferSelect>) {
  let previous = "0".repeat(64);
  for (const record of records) {
    const ciphertext = Buffer.from(record.ciphertext, "base64");
    const expected = sha256(`${previous}|${record.incidentId}|${record.plaintextSha256}|${sha256(ciphertext)}`);
    if (record.previousHash !== previous || record.chainHash !== expected) return false;
    try {
      const body = ciphertext.subarray(0, -16), tag = ciphertext.subarray(-16);
      const decipher = createDecipheriv("aes-256-gcm", evidenceKey(), Buffer.from(record.iv, "base64"));
      decipher.setAAD(Buffer.from(`${record.incidentId}|${record.previousHash}`));
      decipher.setAuthTag(tag);
      const plain = Buffer.concat([decipher.update(body), decipher.final()]);
      if (sha256(plain) !== record.plaintextSha256) return false;
    } catch { return false; }
    previous = record.chainHash;
  }
  return true;
}

export async function getRescueState() {
  await ensureSeeded();
  const [contacts, incidents, locationsDesc, messages, evidence, audit] = await Promise.all([
    db.select().from(rescueContacts).orderBy(asc(rescueContacts.id)),
    db.select().from(rescueIncidents).orderBy(desc(rescueIncidents.createdAt)).limit(20),
    db.select().from(rescueLocations).orderBy(desc(rescueLocations.capturedAt)).limit(100),
    db.select().from(rescueMessages).orderBy(desc(rescueMessages.createdAt)).limit(100),
    db.select({ id: rescueEvidence.id, incidentId: rescueEvidence.incidentId, fileName: rescueEvidence.fileName,
      mimeType: rescueEvidence.mimeType, plaintextSha256: rescueEvidence.plaintextSha256,
      previousHash: rescueEvidence.previousHash, chainHash: rescueEvidence.chainHash,
      byteLength: rescueEvidence.byteLength, createdAt: rescueEvidence.createdAt })
      .from(rescueEvidence).orderBy(desc(rescueEvidence.createdAt)).limit(50),
    db.select().from(rescueAudit).orderBy(desc(rescueAudit.createdAt)).limit(50),
  ]);
  return { contacts, incidents, locations: locationsDesc.reverse(), messages, evidence, audit };
}
export type RescueState = Awaited<ReturnType<typeof getRescueState>>;
