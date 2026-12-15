import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ok, parseJson, requestOrigin, route } from "@/lib/api";
import { emailSchema, issueAuthToken, sendAuthLink } from "@/lib/auth/service";

export const dynamic = "force-dynamic";

export const POST = route({ auth: false, limit: { name: "forgot", max: 6, windowMs: 60 * 60_000 } }, async ({ req }) => {
  const { email } = await parseJson(req, z.object({ email: emailSchema }));
  const [user] = await db.select({ id: users.id, email: users.email }).from(users).where(eq(users.email, email)).limit(1);
  let devLink: string | undefined;
  if (user) {
    const token = await issueAuthToken(user.id, "reset");
    const mail = await sendAuthLink(user.email, "reset", `/reset-password?token=${token}`, requestOrigin(req)).catch(() => null);
    devLink = mail?.devLink;
  }
  // Identical response whether or not the account exists (prevents account enumeration).
  return ok({ sent: true, devLink });
});
