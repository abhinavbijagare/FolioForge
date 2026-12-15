import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { ApiError, ok, parseJson, route } from "@/lib/api";
import { consumeAuthToken, passwordSchema } from "@/lib/auth/service";

export const dynamic = "force-dynamic";

export const POST = route({ auth: false, limit: { name: "reset", max: 10, windowMs: 60 * 60_000 } }, async ({ req }) => {
  const { token, password } = await parseJson(req, z.object({ token: z.string().min(10).max(200), password: passwordSchema }));
  const userId = await consumeAuthToken(token, "reset");
  if (!userId) throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.", "invalid_token");
  await db.update(users).set({ passwordHash: await bcrypt.hash(password, 12) }).where(eq(users.id, userId));
  await db.delete(sessions).where(eq(sessions.userId, userId)); // sign out everywhere
  return ok({ reset: true });
});
