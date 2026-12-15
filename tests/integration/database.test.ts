import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("database integration (auth, portfolios, ownership, export)", () => {
  const emails: string[] = [];
  const unique = () => `it-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;

  afterAll(async () => {
    const { db } = await import("@/db");
    const { users } = await import("@/db/schema");
    for (const e of emails) await db.delete(users).where(eq(users.email, e));
    const { pool } = await import("@/db");
    await pool.end();
  });

  it("registers a user, verifies credentials and rejects bad passwords", async () => {
    const { registerUser, verifyCredentials } = await import("@/lib/auth/service");
    const email = unique();
    emails.push(email);
    const user = await registerUser(email, "correct-horse-battery", "Test User");
    expect(user.passwordHash).not.toContain("correct-horse");
    expect((await verifyCredentials(email, "correct-horse-battery")).id).toBe(user.id);
    await expect(verifyCredentials(email, "wrong-password")).rejects.toMatchObject({ status: 401 });
    await expect(registerUser(email, "another-password", "Dup")).rejects.toMatchObject({ status: 409 });
  });

  it("issues single-use auth tokens", async () => {
    const { registerUser, issueAuthToken, consumeAuthToken } = await import("@/lib/auth/service");
    const email = unique();
    emails.push(email);
    const user = await registerUser(email, "correct-horse-battery", "Token User");
    const token = await issueAuthToken(user.id, "reset");
    expect(await consumeAuthToken(token, "verify")).toBeNull();
    expect(await consumeAuthToken(token, "reset")).toBe(user.id);
    expect(await consumeAuthToken(token, "reset")).toBeNull();
  });

  it("creates, lists, updates and isolates portfolios per owner, then exports a ZIP", async () => {
    const { registerUser } = await import("@/lib/auth/service");
    const { getOwnedPortfolio, insertPortfolio, listPortfolios } = await import("@/features/portfolio/repo");
    const { emptyDesignedPortfolio } = await import("@/features/portfolio/defaults");
    const { runExport } = await import("@/features/export/service");
    const { db } = await import("@/db");
    const { exportJobs } = await import("@/db/schema");

    const [a, b] = [unique(), unique()];
    emails.push(a, b);
    const ua = await registerUser(a, "correct-horse-battery", "Alice Example");
    const ub = await registerUser(b, "correct-horse-battery", "Bob Example");

    const { content, design } = emptyDesignedPortfolio("minimal", "Alice Example", a);
    const created = await insertPortfolio(ua.id, { title: "Alice site", templateId: "minimal", content, design });
    for (let i = 0; i < 10; i++) {
      await insertPortfolio(ua.id, { title: `Alice site ${i + 1}`, templateId: "minimal", content, design });
    }
    expect((await listPortfolios(ua.id, { sort: "updated", page: 1, pageSize: 10 })).total).toBe(11);
    expect((await listPortfolios(ua.id, { q: "alice", sort: "title", page: 1, pageSize: 10 })).items[0].id).toBe(created.id);
    expect((await listPortfolios(ub.id, { sort: "updated", page: 1, pageSize: 10 })).total).toBe(0);
    await expect(getOwnedPortfolio(ub.id, created.id)).rejects.toMatchObject({ status: 404 });
    await expect(getOwnedPortfolio(ua.id, "not-a-uuid")).rejects.toMatchObject({ status: 404 });

    const job = await runExport(ua.id, await getOwnedPortfolio(ua.id, created.id));
    expect(job.status).toBe("succeeded");
    expect(job.sizeBytes).toBeGreaterThan(1000);
    const [row] = await db.select({ zip: exportJobs.zipData }).from(exportJobs).where(eq(exportJobs.id, job.id));
    expect(row.zip?.subarray(0, 2).toString()).toBe("PK");
  });
});
