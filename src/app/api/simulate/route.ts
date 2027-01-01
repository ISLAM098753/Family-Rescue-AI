import { db } from "@/db";
import { simEvents } from "@/db/schema";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

const ALLOWED_KEYS = new Set(["real", "duress", "wrong"]);

export async function GET() {
  try {
    const rows = await db.select().from(simEvents).orderBy(desc(simEvents.id)).limit(12);

    return Response.json({ events: rows.reverse() });
  } catch {
    return Response.json({ events: [] }, { status: 200 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const keyType = typeof body?.keyType === "string" && ALLOWED_KEYS.has(body.keyType)
      ? body.keyType
      : "wrong";
    const facade =
      typeof body?.facade === "string" && body.facade.length <= 160
        ? body.facade
        : "بدون وصف";
    const systemState =
      body?.systemState && typeof body.systemState === "object"
        ? (body.systemState as Record<string, string>)
        : {};

    const [row] = await db
      .insert(simEvents)
      .values({ keyType, facade, systemState })
      .returning();

    return Response.json({ event: row });
  } catch {
    return Response.json({ error: "تعذّر تسجيل الحدث" }, { status: 500 });
  }
}
