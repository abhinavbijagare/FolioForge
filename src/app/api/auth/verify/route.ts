import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, ok, parseJson, requestOrigin, route } from "@/lib/api";
import { consumeAuthToken, issueAuthToken, sendAuthLink } from "@/lib/auth/service";

export const dynamic = "force-dynamic";

/** POST {token} verifies the email. POST {} while signed in re-sends the verification email. */
export const POST = route({ auth: false, limit: { name: "verify", max: 10, windowMs: 60 * 60_000 } }, async ({ req, user }) => {
  const body = await parseJson(req, z.object({ token: z.string().min(10).max(200).optional() }));
  if (body.token) {
    const userId = await consumeAuthToken(body.token, "verify");
    if (!userId) throw new ApiError(400, "This verification link is invalid or has expired.", "invalid_token");
    await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
    return ok({ verified: true });
  }
  if (!user) throw new ApiError(401, "Sign in to resend the verification email.", "unauthorized");
  if (user.emailVerified) return ok({ verified: true });
  const token = await issueAuthToken(user.id, "verify");
  const mail = await sendAuthLink(user.email, "verify", `/verify-email?token=${token}`, requestOrigin(req));
  return ok({ verified: false, mail });
});
