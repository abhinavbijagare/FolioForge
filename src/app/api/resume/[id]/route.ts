import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { resumes } from "@/db/schema";
import { ApiError, ok, route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const DELETE = route<{ id: string }>({}, async ({ user, params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new ApiError(404, "Resume not found.", "not_found");
  const rows = await db.delete(resumes).where(and(eq(resumes.id, params.id), eq(resumes.userId, user.id))).returning({ id: resumes.id });
  if (!rows.length) throw new ApiError(404, "Resume not found.", "not_found");
  return ok({ deleted: true });
});

/** Returns the parsed content of a stored resume so it can be re-used in a new portfolio. */
export const GET = route<{ id: string }>({}, async ({ user, params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new ApiError(404, "Resume not found.", "not_found");
  const [row] = await db
    .select({ id: resumes.id, fileName: resumes.fileName, parseMode: resumes.parseMode, parsedContentJson: resumes.parsedContentJson })
    .from(resumes)
    .where(and(eq(resumes.id, params.id), eq(resumes.userId, user.id)))
    .limit(1);
  if (!row) throw new ApiError(404, "Resume not found.", "not_found");
  return ok({ id: row.id, fileName: row.fileName, mode: row.parseMode, parsed: row.parsedContentJson });
});
