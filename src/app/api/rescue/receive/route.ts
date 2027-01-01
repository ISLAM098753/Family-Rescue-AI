import { db } from "@/db";
import { rescueMessages } from "@/db/schema";
import { eq } from "drizzle-orm";
import { makeAcknowledgement, sign } from "@/lib/rescue-server";

export const dynamic = "force-dynamic";

/** مستقبل فعلي لجهة موثوقة: لا يُصدر إثباتاً إلا بعد التحقق من توقيع الرسالة الأصلية. */
export async function POST(request: Request) {
  const body = await request.text();
  const payload = body.split("\n")[0];
  const id = /(?:^|;)id=([^;]+)/.exec(payload)?.[1];
  if (!id) return new Response("invalid payload", { status: 400 });
  const [message] = await db.select().from(rescueMessages).where(eq(rescueMessages.id, id)).limit(1);
  const provided = request.headers.get("X-Rescue-Signature") ?? /(?:^|\n)signature=([a-f0-9]+)/i.exec(body)?.[1];
  if (!message || message.payload !== payload || !provided || provided !== sign(payload) || message.signature !== provided) {
    return new Response("invalid signature", { status: 403 });
  }
  return new Response(makeAcknowledgement(message), { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
