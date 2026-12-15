import { z } from "zod";

const serverSchema = z.object({
  DATABASE_URL: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  GITHUB_TOKEN: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  ALLOW_DEV_EMAIL_LINKS: z.string().optional(),
  EXPORT_VERIFY_BUILD: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

/** Validates and returns server environment variables. Throws a readable error when misconfigured. */
export function getEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export function getAppUrl(): string {
  return (getEnv().NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Which optional integrations are configured. Safe to expose to the UI (booleans only). */
export function getCapabilities() {
  const env = getEnv();
  return {
    ai: Boolean(env.OPENAI_API_KEY),
    email: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
    google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    githubToken: Boolean(env.GITHUB_TOKEN),
    devEmailLinks: env.ALLOW_DEV_EMAIL_LINKS === "true",
    // Defaults to on (exports are installed + built in a temp dir before download), off on Vercel serverless.
    verifyExportBuild: env.EXPORT_VERIFY_BUILD ? env.EXPORT_VERIFY_BUILD === "true" : !process.env.VERCEL,
  };
}
