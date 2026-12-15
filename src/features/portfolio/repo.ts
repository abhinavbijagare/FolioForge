import "server-only";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { portfolios } from "@/db/schema";
import { ApiError } from "@/lib/api";
import { slugify } from "@/lib/id";
import { contentSchema, designSchema } from "@/schemas/portfolio";
import type { PortfolioContent, PortfolioDesign, TemplateId } from "@/portfolio-kit/types";

export interface PortfolioRecord {
  id: string;
  userId: string;
  title: string;
  slug: string;
  templateId: TemplateId;
  content: PortfolioContent;
  design: PortfolioDesign;
  status: "draft" | "published";
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

type Row = typeof portfolios.$inferSelect;

export function toRecord(row: Row): PortfolioRecord {
  // Stored JSON is re-validated on read so a corrupted row can never crash the renderer.
  const content = contentSchema.parse(row.contentJson);
  const design = designSchema.parse(row.designJson);
  return { ...row, templateId: row.templateId as TemplateId, content, design, status: row.status === "published" ? "published" : "draft" };
}

/** Ownership-checked fetch. Every sensitive operation goes through this. */
export async function getOwnedPortfolio(userId: string, id: string): Promise<PortfolioRecord> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError(404, "Portfolio not found.", "not_found");
  const [row] = await db.select().from(portfolios).where(and(eq(portfolios.id, id), eq(portfolios.userId, userId))).limit(1);
  if (!row) throw new ApiError(404, "Portfolio not found.", "not_found");
  return toRecord(row);
}

export async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base);
  for (let i = 0; i < 6; i++) {
    const candidate = i === 0 ? `${root}-${Math.random().toString(36).slice(2, 6)}` : `${root}-${Math.random().toString(36).slice(2, 8)}`;
    const [hit] = await db.select({ id: portfolios.id }).from(portfolios).where(eq(portfolios.slug, candidate)).limit(1);
    if (!hit) return candidate;
  }
  throw new ApiError(500, "Could not allocate a unique portfolio URL.", "slug");
}

export async function insertPortfolio(userId: string, input: { title: string; templateId: TemplateId; content: PortfolioContent; design: PortfolioDesign }) {
  const slug = await uniqueSlug(input.content.personal.fullName || input.title);
  const [row] = await db
    .insert(portfolios)
    .values({ userId, title: input.title, slug, templateId: input.templateId, contentJson: input.content, designJson: input.design })
    .returning();
  return toRecord(row);
}

export interface ListQuery {
  q?: string;
  sort: "updated" | "created" | "title";
  page: number;
  pageSize: number;
}

export async function listPortfolios(userId: string, query: ListQuery) {
  const term = query.q?.trim();
  const where = and(
    eq(portfolios.userId, userId),
    term ? or(ilike(portfolios.title, `%${term.replace(/[%_]/g, "\\$&")}%`), sql`${portfolios.contentJson}->'personal'->>'fullName' ilike ${`%${term.replace(/[%_]/g, "\\$&")}%`}`) : undefined,
  );
  const order = query.sort === "title" ? asc(portfolios.title) : query.sort === "created" ? desc(portfolios.createdAt) : desc(portfolios.updatedAt);
  const [{ value: total }] = await db.select({ value: count() }).from(portfolios).where(where);
  const rows = await db
    .select({
      id: portfolios.id,
      title: portfolios.title,
      slug: portfolios.slug,
      templateId: portfolios.templateId,
      status: portfolios.status,
      updatedAt: portfolios.updatedAt,
      createdAt: portfolios.createdAt,
      designJson: portfolios.designJson,
      fullName: sql<string>`coalesce(${portfolios.contentJson}->'personal'->>'fullName', '')`,
      headline: sql<string>`coalesce(${portfolios.contentJson}->'personal'->>'title', '')`,
    })
    .from(portfolios)
    .where(where)
    .orderBy(order)
    .limit(query.pageSize)
    .offset((query.page - 1) * query.pageSize);
  return { items: rows, total, page: query.page, pageSize: query.pageSize };
}
