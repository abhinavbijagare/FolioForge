import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requestOrigin } from "@/lib/api";
import { createUserWithProfile } from "@/lib/auth/service";
import { createSession } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const env = getEnv();
  const origin = requestOrigin(req);
  const url = new URL(req.url);
  const jar = await cookies();
  const state = jar.get("pf_oauth_state")?.value;
  jar.delete("pf_oauth_state");
  const code = url.searchParams.get("code");
  const back = (error: string) => NextResponse.redirect(`${origin}/login?error=${error}`);
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return back("google_not_configured");
  if (!code || !state || state !== url.searchParams.get("state")) return back("google_failed");

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return back("google_failed");
    const { access_token } = (await tokenRes.json()) as { access_token: string };
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${access_token}` } });
    if (!infoRes.ok) return back("google_failed");
    const info = (await infoRes.json()) as { sub: string; email?: string; email_verified?: boolean; name?: string };
    if (!info.email || !info.email_verified) return back("google_unverified");

    const email = info.email.toLowerCase();
    let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) user = await createUserWithProfile({ email, passwordHash: null, googleId: info.sub, fullName: info.name, verified: true });
    else if (!user.googleId) await db.update(users).set({ googleId: info.sub, emailVerifiedAt: user.emailVerifiedAt ?? new Date() }).where(eq(users.id, user.id));
    await createSession(user.id);
    return NextResponse.redirect(`${origin}/dashboard`);
  } catch {
    return back("google_failed");
  }
}
