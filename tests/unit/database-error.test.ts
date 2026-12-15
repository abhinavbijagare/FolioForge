import { describe, expect, it } from "vitest";
import { databaseFailure } from "@/lib/database-error";

describe("databaseFailure", () => {
  it("explains an unavailable local database without exposing the underlying error", () => {
    expect(databaseFailure({ cause: { code: "ECONNREFUSED", message: "private connection detail" } })).toEqual({
      status: 503,
      code: "database_unavailable",
      message: "FolioForge can't reach PostgreSQL. Start PostgreSQL or update DATABASE_URL, then try again.",
    });
  });

  it("directs users to synchronize an outdated schema", () => {
    expect(databaseFailure({ code: "42703" })?.code).toBe("database_schema_outdated");
  });

  it("does not relabel unrelated failures", () => {
    expect(databaseFailure(new Error("not a database error"))).toBeNull();
  });
});
