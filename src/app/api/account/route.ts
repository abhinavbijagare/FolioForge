import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { exportJobs, importedSources, portfolios, readmes, resumes, users } from "@/db/schema";
import { ApiError, ok, parseJson, route } from "@/lib/api";
import { destroySession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const schema = z.object({
  scope: z.enum(["data", "account"]),
  confirm: z.literal("DELETE"),
  password: z.string().max(200).optional(),
});

/**
 * scope "data": erases portfolios, READMEs, resumes, imports and exports but keeps the account.
 * scope "account": erases everything including the login (all child rows cascade).
 */
export const DELETE = route({ limit: { name: "account-delete", max: 5, windowMs: 60 * 60_000 } }, async ({ req, user }) => {
  const input = await parseJson(req, schema);
  const [row] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1);
  if (row?.hash) {
    if (!input.password || !(await bcrypt.compare(input.password, row.hash))) throw new ApiError(403, "Password is incorrect.", "invalid_credentials");
  }
  if (input.scope === "data") {
    await db.transaction(async (tx) => {
      await tx.delete(exportJobs).where(eq(exportJobs.userId, user.id));
      await tx.delete(readmes).where(eq(readmes.userId, user.id));
      await tx.delete(portfolios).where(eq(portfolios.userId, user.id));
      await tx.delete(resumes).where(eq(resumes.userId, user.id));
      await tx.delete(importedSources).where(eq(importedSources.userId, user.id));
    });
    return ok({ deleted: "data" });
  }
  await db.delete(users).where(eq(users.id, user.id));
  await destroySession();
  return ok({ deleted: "account" });
});
