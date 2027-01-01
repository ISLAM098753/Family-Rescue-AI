import { db } from "@/db";
import { rescueAudit, rescueContacts, rescueEvidence, rescueIncidents, rescueLocations, rescueMessages } from "@/db/schema";
import { and, asc, desc, eq, inArray, lte } from "drizzle-orm";
import { assessRisk, canonicalSos, nextRetry } from "@/lib/rescue";
import { getRescueState, makeAcknowledgement, sealEvidence, sign, verifyAcknowledgement, verifyEvidenceChain } from "@/lib/rescue-server";
import { randomUUID } from "node:crypto";

export const dynamic = "force-dynamic";
const error = (message: string, status = 400) => Response.json({ ok: false, error: message }, { status });
const audit = (action: string, detail: string, incidentId?: string) => db.insert(rescueAudit).values({ action, detail, incidentId });

function publicHttps(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const blocked = host === "localhost" || host === "::1" || host.startsWith("127.") || host.startsWith("10.") ||
      host.startsWith("192.168.") || host.startsWith("169.254.") || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    return url.protocol === "https:" && !blocked ? url.toString() : null;
  } catch { return null; }
}

async function dispatchDue() {
  const due = await db.select().from(rescueMessages).where(and(
    inArray(rescueMessages.status, ["queued", "failed"]), lte(rescueMessages.nextAttemptAt, new Date()),
  )).orderBy(asc(rescueMessages.createdAt)).limit(20);
  for (const message of due) {
    if (!message.transport.startsWith("https:")) continue;
    const endpoint = publicHttps(message.transport.slice(6));
    const attempts = message.attempts + 1;
    if (!endpoint) {
      const retry = nextRetry(attempts);
      await db.update(rescueMessages).set({ attempts, status: retry.expired ? "expired" : "failed",
        nextAttemptAt: new Date(retry.at), lastError: "وجهة HTTPS عامة غير صالحة" }).where(eq(rescueMessages.id, message.id));
      continue;
    }
    try {
      const response = await fetch(endpoint, {
        method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
        headers: { "Content-Type": "text/plain; charset=utf-8", "X-Rescue-Signature": message.signature },
        body: `${message.payload}\nsignature=${message.signature}`,
      });
      const body = (await response.text()).trim().slice(0, 4096);
      if (response.ok) {
        const acknowledged = body.startsWith("ack;") && verifyAcknowledgement(body, message);
        await db.update(rescueMessages).set({
          attempts, status: acknowledged ? "acknowledged" : "sent", sentAt: new Date(),
          acknowledgedAt: acknowledged ? new Date() : null, lastError: acknowledged ? null : "الخادم قبل الطلب لكنه لم يقدم إثبات استلام",
        }).where(eq(rescueMessages.id, message.id));
      } else {
        const retry = nextRetry(attempts);
        await db.update(rescueMessages).set({ attempts, status: retry.expired ? "expired" : "failed",
          nextAttemptAt: new Date(retry.at), lastError: `HTTP ${response.status}` }).where(eq(rescueMessages.id, message.id));
      }
    } catch (caught) {
      const retry = nextRetry(attempts);
      await db.update(rescueMessages).set({ attempts, status: retry.expired ? "expired" : "failed",
        nextAttemptAt: new Date(retry.at), lastError: caught instanceof Error ? caught.message.slice(0, 240) : "transport error" })
        .where(eq(rescueMessages.id, message.id));
    }
  }
}

export async function GET() {
  return Response.json({ ok: true, state: await getRescueState() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "addContact") {
      const name = String(body.name ?? "").trim();
      const phone = String(body.phone ?? "").trim() || null;
      const rawEndpoint = String(body.endpointUrl ?? "").trim();
      const endpointUrl = rawEndpoint ? publicHttps(rawEndpoint) : null;
      if (name.length < 2 || name.length > 80) return error("اسم جهة الاتصال مطلوب (2–80 حرفاً)");
      if (rawEndpoint && !endpointUrl) return error("المسار يجب أن يكون HTTPS عاماً وليس عنواناً داخلياً");
      if (!phone && !endpointUrl) return error("أضف هاتفاً أو مسار HTTPS واحداً على الأقل");
      await db.insert(rescueContacts).values({ name, phone, endpointUrl, trustLevel: 2 });
      await audit("contact_added", name);
    }

    else if (action === "location") {
      const latitude = Number(body.latitude), longitude = Number(body.longitude), accuracyMeters = Number(body.accuracyMeters);
      if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return error("إحداثيات غير صالحة");
      if (!Number.isFinite(accuracyMeters) || accuracyMeters <= 0 || accuracyMeters > 100_000) return error("هامش خطأ غير صالح");
      const allowed = new Set(["GPS", "NETWORK", "BLE", "WIFI_RTT", "UWB", "LAST_KNOWN", "MANUAL"]);
      const source = String(body.source ?? "MANUAL"); if (!allowed.has(source)) return error("مصدر موقع غير معروف");
      const capturedAt = body.capturedAt ? new Date(String(body.capturedAt)) : new Date();
      if (Number.isNaN(capturedAt.getTime()) || capturedAt.getTime() > Date.now() + 300_000) return error("وقت الموقع غير صالح");
      const incidentId = body.incidentId ? String(body.incidentId) : null;
      await db.insert(rescueLocations).values({ incidentId, latitude, longitude, accuracyMeters, source, capturedAt });
      const [active] = await db.select().from(rescueIncidents).where(eq(rescueIncidents.status, "active")).orderBy(desc(rescueIncidents.createdAt)).limit(1);
      if (active) await db.update(rescueIncidents).set({ lastLat: latitude, lastLon: longitude, accuracyMeters, locationSource: source, locationTime: capturedAt }).where(eq(rescueIncidents.id, active.id));
      await audit("location_recorded", `${source}; ±${accuracyMeters}m`, incidentId ?? active?.id);
    }

    else if (action === "sos") {
      const incidentId = randomUUID(), created = new Date(), createdAtMs = created.getTime();
      const [last] = await db.select().from(rescueLocations).orderBy(desc(rescueLocations.capturedAt)).limit(1);
      await db.insert(rescueIncidents).values({ id: incidentId, trigger: "manual", note: last ? null : "لا يوجد موقع موثوق عند الإنشاء" });
      const contacts = await db.select().from(rescueContacts).where(eq(rescueContacts.enabled, true));
      const createMessage = async (contactId: number | null, transport: string, status: string, lastError: string | null = null) => {
        const id = randomUUID(), nonce = randomUUID();
        const payload = canonicalSos({ id, incidentId, createdAtMs, nonce,
          latitude: last?.latitude ?? null, longitude: last?.longitude ?? null, accuracyMeters: last?.accuracyMeters ?? null });
        await db.insert(rescueMessages).values({ id, incidentId, contactId, transport, payload, nonce,
          signature: sign(payload), status, nextAttemptAt: created, lastError });
      };
      await createMessage(null, "local", "stored");
      for (const contact of contacts) {
        if (contact.endpointUrl) await createMessage(contact.id, `https:${contact.endpointUrl}`, "queued");
        else await createMessage(contact.id, "unavailable", "stored", "الهاتف محفوظ؛ إرسال SMS يتم من تطبيق Android لا من الخادم");
      }
      await audit("sos_created", last ? "مع آخر موقع موثوق" : "بدون إحداثيات", incidentId);
      await dispatchDue();
    }

    else if (action === "dispatch") await dispatchDue();

    else if (action === "resolve") {
      const id = String(body.incidentId ?? "");
      const result = await db.update(rescueIncidents).set({ status: "resolved", resolvedAt: new Date() })
        .where(and(eq(rescueIncidents.id, id), eq(rescueIncidents.status, "active"))).returning({ id: rescueIncidents.id });
      if (!result.length) return error("الحادث غير موجود أو مغلق", 404);
      await audit("incident_resolved", "أُغلق الحادث مع الاحتفاظ بالسجل", id);
    }

    else if (action === "assess") {
      const number = (key: string, max: number) => Math.max(0, Math.min(max, Number(body[key]) || 0));
      const assessment = assessRisk({
        speedKph: number("speedKph", 250), routeDeviationMeters: number("routeDeviationMeters", 100_000),
        connectionGapMinutes: number("connectionGapMinutes", 10_000), locationAccuracyMeters: number("locationAccuracyMeters", 100_000) || 10_000,
        stationaryMinutes: number("stationaryMinutes", 10_000), failedUnlocks: Math.floor(number("failedUnlocks", 100)),
      });
      const incidentId = body.incidentId ? String(body.incidentId) : null;
      if (incidentId) await db.update(rescueIncidents).set({ riskScore: assessment.score, riskLevel: assessment.level, riskConfidence: assessment.confidence }).where(eq(rescueIncidents.id, incidentId));
      await audit("risk_assessed", `${assessment.level}; score=${assessment.score}; confidence=${assessment.confidence.toFixed(2)}; no auto SOS`, incidentId ?? undefined);
      return Response.json({ ok: true, assessment, state: await getRescueState() });
    }

    else if (action === "evidence") {
      const incidentId = String(body.incidentId ?? "");
      const [incident] = await db.select().from(rescueIncidents).where(eq(rescueIncidents.id, incidentId)).limit(1);
      if (!incident) return error("أنشئ حادثاً قبل حفظ الدليل");
      const encoded = String(body.dataBase64 ?? "").replace(/\s/g, "");
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) return error("ترميز الملف غير صالح");
      const plaintext = Buffer.from(encoded, "base64");
      if (!plaintext.length || plaintext.length > 2 * 1024 * 1024) return error("حجم الدليل بين بايت واحد و2MB");
      const [last] = await db.select().from(rescueEvidence).orderBy(desc(rescueEvidence.createdAt)).limit(1);
      const previousHash = last?.chainHash ?? "0".repeat(64);
      const sealed = sealEvidence({ incidentId, plaintext, previousHash });
      const id = randomUUID();
      const fileName = String(body.fileName ?? "evidence.bin").replace(/[^\p{L}\p{N}._-]/gu, "_").slice(0, 120);
      await db.insert(rescueEvidence).values({ id, incidentId, fileName,
        mimeType: String(body.mimeType ?? "application/octet-stream").slice(0, 100),
        ...sealed, previousHash, byteLength: plaintext.length });
      await audit("evidence_sealed", `${fileName}; sha256=${sealed.plaintextSha256}`, incidentId);
      return Response.json({ ok: true, evidenceId: id, chainHash: sealed.chainHash, state: await getRescueState() });
    }

    else if (action === "verifyEvidence") {
      const records = await db.select().from(rescueEvidence).orderBy(asc(rescueEvidence.createdAt), asc(rescueEvidence.id));
      const valid = verifyEvidenceChain(records);
      await audit("evidence_verified", `${valid ? "valid" : "invalid"}; records=${records.length}`);
      return Response.json({ ok: true, verification: { valid, count: records.length }, state: await getRescueState() });
    }

    else if (action === "ack") {
      const ack = String(body.ack ?? "").trim();
      const id = /(?:^|;)id=([^;]+)/.exec(ack)?.[1];
      if (!id) return error("إثبات الاستلام لا يحتوي معرف الرسالة");
      const [message] = await db.select().from(rescueMessages).where(eq(rescueMessages.id, id)).limit(1);
      if (!message || !verifyAcknowledgement(ack, message)) return error("إثبات الاستلام غير صالح", 403);
      await db.update(rescueMessages).set({ status: "acknowledged", acknowledgedAt: new Date(), sentAt: message.sentAt ?? new Date(), lastError: null }).where(eq(rescueMessages.id, id));
      await audit("sos_acknowledged", id, message.incidentId);
    }

    else return error("إجراء غير معروف");
    return Response.json({ ok: true, state: await getRescueState() });
  } catch (caught) {
    return error(caught instanceof Error ? caught.message : "تعذر تنفيذ العملية", 500);
  }
}
