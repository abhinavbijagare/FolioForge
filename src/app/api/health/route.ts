import { db } from "@/db";
import { sql } from "drizzle-orm";
import { databaseFailure } from "@/lib/database-error";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch (error) {
    const databaseError = databaseFailure(error);
    if (!databaseError) console.error("[health] database check failed:", error instanceof Error ? error.name : "unknown");
    return Response.json(
      { ok: false, error: databaseError?.message ?? "Database health check failed." },
      { status: databaseError?.status ?? 503 },
    );
  }
}
