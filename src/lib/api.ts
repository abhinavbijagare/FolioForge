import "server-only";
import { ZodError, type ZodType } from "zod";
import { getCurrentUser, type SessionUser } from "@/lib/auth/session";
import { databaseFailure } from "@/lib/database-error";
import { rateLimit } from "@/lib/rate-limit";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: string = "error",
  ) {
    super(message);
  }
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; code: string; details?: unknown } };

export interface RouteContext<P> {
  req: Request;
  user: SessionUser;
  params: P;
}

interface RouteOptions {
  /** Require an authenticated session (default true). */
  auth?: boolean;
  /** Rate limit bucket for expensive operations. */
  limit?: { name: string; max: number; windowMs: number };
  /** Skip same-origin check (only for GET-style callbacks). */
  skipOriginCheck?: boolean;
}

function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function sameOrigin(req: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return true;
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients; cookies are SameSite=Lax regardless
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function ok<T>(data: T, init?: ResponseInit): Response {
  return Response.json({ ok: true, data } satisfies ApiResponse<T>, init);
}

export function fail(status: number, message: string, code = "error", details?: unknown): Response {
  return Response.json({ ok: false, error: { message, code, details } } satisfies ApiResponse<never>, {
    status,
  });
}

/** Wraps a route handler with auth, CSRF origin check, rate limiting and uniform error handling. */
export function route<P = Record<string, never>>(
  options: RouteOptions,
  handler: (ctx: RouteContext<P>) => Promise<Response>,
) {
  return async (req: Request, ctx: { params: Promise<P> }): Promise<Response> => {
    try {
      if (!options.skipOriginCheck && !sameOrigin(req)) throw new ApiError(403, "Cross-origin request blocked.", "forbidden");
      const user = await getCurrentUser();
      if (options.auth !== false && !user) throw new ApiError(401, "Your session has expired. Please sign in again.", "unauthorized");
      if (options.limit) {
        const key = `${options.limit.name}:${user?.id ?? clientIp(req)}`;
        const result = rateLimit(key, options.limit.max, options.limit.windowMs);
        if (!result.allowed) {
          throw new ApiError(429, `Too many requests. Try again in ${result.retryAfterSeconds}s.`, "rate_limited");
        }
      }
      const params = ctx?.params ? await ctx.params : ({} as P);
      return await handler({ req, user: user as SessionUser, params });
    } catch (error) {
      if (error instanceof ApiError) return fail(error.status, error.message, error.code);
      if (error instanceof ZodError) {
        return fail(400, error.issues[0]?.message ?? "Invalid request.", "validation", error.issues.map((i) => ({ path: i.path, message: i.message })));
      }
      const databaseError = databaseFailure(error);
      if (databaseError) {
        console.error("[api] database error:", databaseError.code);
        return fail(databaseError.status, databaseError.message, databaseError.code);
      }
      console.error("[api] unhandled error:", error instanceof Error ? error.name : "unknown");
      return fail(500, "Something went wrong on our side. Please try again.", "internal");
    }
  };
}

export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "Request body must be valid JSON.", "bad_json");
  }
  return schema.parse(body);
}

/** Public origin of this deployment (configured URL first, then proxy headers). */
export function requestOrigin(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "localhost:3000";
  const proto = req.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
