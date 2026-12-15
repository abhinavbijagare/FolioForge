import { ok, route } from "@/lib/api";
import { destroySession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const POST = route({ auth: false }, async () => {
  await destroySession();
  return ok({ signedOut: true });
});
