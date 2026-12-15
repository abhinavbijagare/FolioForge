import { z } from "zod";
import { fail, ok, parseJson, requestOrigin, route } from "@/lib/api";
import { emailSchema, issueAuthToken, passwordSchema, registerUser, sendAuthLink } from "@/lib/auth/service";
import { createSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const schema = z.object({ email: emailSchema, password: passwordSchema, fullName: z.string().trim().min(1, "Enter your name").max(120) });

export const POST = route({ auth: false, limit: { name: "register", max: 8, windowMs: 60 * 60_000 } }, async ({ req }) => {
  const input = await parseJson(req, schema);
  const user = await registerUser(input.email, input.password, input.fullName);
  await createSession(user.id);
  const token = await issueAuthToken(user.id, "verify");
  const mail = await sendAuthLink(user.email, "verify", `/verify-email?token=${token}`, requestOrigin(req)).catch(() => null);
  if (!user) return fail(500, "Could not create account");
  return ok({ mail: mail ?? { delivered: false } });
});
