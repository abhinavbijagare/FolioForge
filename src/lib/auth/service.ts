import "server-only";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { authTokens, profiles, subscriptions, users } from "@/db/schema";
import { ApiError } from "@/lib/api";
import { getCapabilities, getEnv } from "@/lib/env";
import { hashToken, newToken } from "./session";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine((p) => Buffer.byteLength(p) <= 72, "Password is too long (max 72 bytes)");

const BCRYPT_COST = 12;
// Valid hash used to equalise timing when the account doesn't exist.
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5eB7R7mV9q8m3K3Q9s5qkq9Zl1Yg1Zy";

export async function createUserWithProfile(input: { email: string; passwordHash: string | null; googleId?: string; fullName?: string; verified?: boolean }) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({ email: input.email, passwordHash: input.passwordHash, googleId: input.googleId, emailVerifiedAt: input.verified ? new Date() : null })
      .returning();
    await tx.insert(profiles).values({ userId: user.id, email: input.email, fullName: input.fullName ?? "" });
    await tx.insert(subscriptions).values({ userId: user.id, plan: "free", status: "active" });
    return user;
  });
}

export async function registerUser(email: string, password: string, fullName: string) {
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) throw new ApiError(409, "An account with this email already exists. Try signing in instead.", "email_taken");
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  return createUserWithProfile({ email, passwordHash, fullName });
}

export async function verifyCredentials(email: string, password: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.passwordHash || !valid) throw new ApiError(401, "Incorrect email or password.", "invalid_credentials");
  return user;
}

const TOKEN_TTL_MS = { verify: 24 * 3600 * 1000, reset: 60 * 60 * 1000 } as const;

export async function issueAuthToken(userId: string, type: "verify" | "reset"): Promise<string> {
  const token = newToken();
  await db.insert(authTokens).values({ userId, type, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS[type]) });
  return token;
}

/** Marks a token as used and returns its owner, or null when invalid/expired/used. */
export async function consumeAuthToken(token: string, type: "verify" | "reset"): Promise<string | null> {
  const rows = await db
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(authTokens.tokenHash, hashToken(token)), eq(authTokens.type, type), isNull(authTokens.usedAt), gt(authTokens.expiresAt, new Date())))
    .returning({ userId: authTokens.userId });
  return rows[0]?.userId ?? null;
}

export interface MailResult {
  delivered: boolean;
  /** Only populated when no email provider is configured AND ALLOW_DEV_EMAIL_LINKS=true. */
  devLink?: string;
}

/** Sends an auth email through Resend when configured. Never exposes links unless explicitly in dev-link mode. */
export async function sendAuthLink(to: string, kind: "verify" | "reset", path: string, baseUrl: string): Promise<MailResult> {
  const link = `${baseUrl}${path}`;
  const caps = getCapabilities();
  if (!caps.email) {
    console.warn(`[mail] Email provider not configured; ${kind} email for a user was not sent.`);
    return caps.devEmailLinks ? { delivered: false, devLink: link } : { delivered: false };
  }
  const env = getEnv();
  const subject = kind === "verify" ? "Verify your FolioForge email" : "Reset your FolioForge password";
  const lead = kind === "verify" ? "Confirm your email address to finish setting up your account." : "Use the link below to choose a new password. It expires in 1 hour.";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to,
      subject,
      html: `<p>${lead}</p><p><a href="${link}">${link}</a></p><p>If you didn't request this, you can ignore this email.</p>`,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res?.ok) {
    console.error("[mail] Resend delivery failed");
    return { delivered: false };
  }
  return { delivered: true };
}
