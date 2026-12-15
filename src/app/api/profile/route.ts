import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { ok, parseJson, route } from "@/lib/api";
import { profileUpdateSchema } from "@/schemas/profile";

export const dynamic = "force-dynamic";

export const PATCH = route({}, async ({ req, user }) => {
  const input = await parseJson(req, profileUpdateSchema);
  await db.update(profiles).set(input).where(eq(profiles.userId, user.id));
  return ok({ saved: true });
});
