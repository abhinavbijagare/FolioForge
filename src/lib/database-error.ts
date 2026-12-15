const CONNECTION_CODES = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EHOSTUNREACH", "ENETUNREACH", "ENOTFOUND", "EAI_AGAIN", "57P03"]);
const SCHEMA_CODES = new Set(["42P01", "42703", "3F000"]);

function findCode(error: unknown): string | undefined {
  const seen = new Set<object>();
  let current = error;
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    if ("code" in current && typeof current.code === "string") return current.code;
    current = "cause" in current ? current.cause : undefined;
  }
  return undefined;
}

export function databaseFailure(error: unknown): { status: number; code: string; message: string } | null {
  const code = findCode(error);
  if (!code) return null;

  if (CONNECTION_CODES.has(code)) {
    return {
      status: 503,
      code: "database_unavailable",
      message: "FolioForge can't reach PostgreSQL. Start PostgreSQL or update DATABASE_URL, then try again.",
    };
  }
  if (SCHEMA_CODES.has(code)) {
    return {
      status: 503,
      code: "database_schema_outdated",
      message: "The database schema is missing or out of date. Start PostgreSQL, run npm run db:push, then try again.",
    };
  }
  if (code === "28P01") {
    return {
      status: 503,
      code: "database_auth_failed",
      message: "PostgreSQL rejected the configured credentials. Check DATABASE_URL in .env.",
    };
  }
  if (code === "3D000") {
    return {
      status: 503,
      code: "database_missing",
      message: "The database in DATABASE_URL does not exist. Create it, then run npm run db:push.",
    };
  }
  return null;
}
