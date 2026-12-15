import { z } from "zod";
import { ok, parseJson, route } from "@/lib/api";
import { emailSchema, verifyCredentials } from "@/lib/auth/service";
import { createSession } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { ApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

const schema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password").max(200) });

export const POST = route({ auth: false, limit: { name: "login", max: 20, windowMs: 10 * 60_000 } }, async ({ req }) => {
  const input = await parseJson(req, schema);
  const perEmail = rateLimit(`login-email:${input.email}`, 8, 10 * 60_000);
  if (!perEmail.allowed) throw new ApiError(429, `Too many attempts for this account. Try again in ${perEmail.retryAfterSeconds}s.`, "rate_limited");
  const user = await verifyCredentials(input.email, input.password);
  await createSession(user.id);
  return ok({ id: user.id });
});
