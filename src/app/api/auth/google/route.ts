import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requestOrigin } from "@/lib/api";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const env = getEnv();
  const origin = requestOrigin(req);
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.redirect(`${origin}/login?error=google_not_configured`);
  }
  const state = randomBytes(16).toString("base64url");
  (await cookies()).set("pf_oauth_state", state, { httpOnly: true, sameSite: "lax", maxAge: 600, path: "/", secure: origin.startsWith("https://") });
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: `${origin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}
