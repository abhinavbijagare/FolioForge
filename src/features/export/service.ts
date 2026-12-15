import "server-only";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { exportJobs } from "@/db/schema";
import { getCapabilities } from "@/lib/env";
import type { PortfolioRecord } from "@/features/portfolio/repo";
import { buildProjectFiles, type ProjectFiles } from "./files";
import { validateProject } from "./validate";
import { createZip } from "./zip";

const run = promisify(execFile);
const npmCommand = process.platform === "win32" ? "cmd.exe" : "npm";
const npmArgs = process.platform === "win32" ? ["/d", "/s", "/c", "npm.cmd"] : [];

/** Installs dependencies and runs the production build in an isolated temp directory. */
export async function verifyProjectBuild(files: ProjectFiles): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "pf-export-"));
  try {
    for (const [p, body] of Object.entries(files)) {
      const target = path.join(dir, p);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, body);
    }
    const opts = (nodeEnv: "development" | "production") => ({
      cwd: dir,
      timeout: 5 * 60_000,
      maxBuffer: 10 * 1024 * 1024,
      env: { ...process.env, CI: "1", NODE_ENV: nodeEnv },
    });
    await run(npmCommand, [...npmArgs, "install", "--no-audit", "--no-fund", "--loglevel=error"], opts("development"));
    await run(npmCommand, [...npmArgs, "run", "build"], opts("production"));
  } catch (error) {
    const e = error as { stderr?: string; stdout?: string; message: string };
    const tail = `${e.stdout ?? ""}\n${e.stderr ?? ""}`.trim().split("\n").slice(-12).join("\n");
    throw new Error(`Build verification failed:\n${tail || e.message}`);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export interface ExportSummary {
  id: string;
  status: string;
  errorMessage: string | null;
  fileName: string | null;
  sizeBytes: number | null;
  portfolioTitle: string;
  createdAt: Date;
  completedAt: Date | null;
  verifiedBuild: boolean;
}

const summaryColumns = {
  id: exportJobs.id,
  status: exportJobs.status,
  errorMessage: exportJobs.errorMessage,
  fileName: exportJobs.fileName,
  sizeBytes: exportJobs.sizeBytes,
  portfolioTitle: exportJobs.portfolioTitle,
  createdAt: exportJobs.createdAt,
  completedAt: exportJobs.completedAt,
  validation: exportJobs.validationJson,
};

function toSummary(row: { validation: unknown } & Omit<ExportSummary, "verifiedBuild">): ExportSummary {
  const { validation, ...rest } = row;
  return { ...rest, verifiedBuild: Boolean((validation as { buildVerified?: boolean } | null)?.buildVerified) };
}

/** Generates, validates (and optionally build-verifies) a ZIP. The ZIP is only stored when every check passes. */
export async function runExport(userId: string, portfolio: PortfolioRecord): Promise<ExportSummary> {
  const [job] = await db.insert(exportJobs).values({ userId, portfolioId: portfolio.id, portfolioTitle: portfolio.title, status: "running" }).returning({ id: exportJobs.id });
  try {
    const { files, slug } = await buildProjectFiles({ title: portfolio.title, content: portfolio.content, design: portfolio.design, templateId: portfolio.templateId });
    const validation = validateProject(files);
    if (!validation.ok) throw new Error(`Validation failed: ${validation.errors.slice(0, 3).join("; ")}`);
    const buildVerified = getCapabilities().verifyExportBuild;
    if (buildVerified) await verifyProjectBuild(files);
    const zip = await createZip(files, `${slug}-portfolio`);
    await db
      .update(exportJobs)
      .set({ status: "succeeded", fileName: `${slug}-portfolio.zip`, sizeBytes: zip.length, zipData: zip, validationJson: { ...validation, buildVerified }, completedAt: new Date() })
      .where(eq(exportJobs.id, job.id));
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 1500) : "Export failed";
    await db.update(exportJobs).set({ status: "failed", errorMessage: message, completedAt: new Date() }).where(eq(exportJobs.id, job.id));
  }
  return getExportSummary(userId, job.id);
}

export async function getExportSummary(userId: string, id: string): Promise<ExportSummary> {
  const [row] = await db.select(summaryColumns).from(exportJobs).where(and(eq(exportJobs.id, id), eq(exportJobs.userId, userId))).limit(1);
  if (!row) throw new Error("NOT_FOUND");
  return toSummary(row);
}

export async function listExports(userId: string, limit = 50): Promise<ExportSummary[]> {
  const rows = await db.select(summaryColumns).from(exportJobs).where(eq(exportJobs.userId, userId)).orderBy(desc(exportJobs.createdAt)).limit(limit);
  return rows.map(toSummary);
}
