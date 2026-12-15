import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { readmes } from "@/db/schema";
import { ApiError, ok, parseJson, route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const PATCH = route<{ id: string }>({}, async ({ req, user, params }) => {
  const { markdown } = await parseJson(req, z.object({ markdown: z.string().max(100_000) }));
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new ApiError(404, "README not found.", "not_found");
  const rows = await db
    .update(readmes)
    .set({ markdownContent: markdown })
    .where(and(eq(readmes.id, params.id), eq(readmes.userId, user.id)))
    .returning({ updatedAt: readmes.updatedAt });
  if (!rows.length) throw new ApiError(404, "README not found.", "not_found");
  return ok({ updatedAt: rows[0].updatedAt });
});
