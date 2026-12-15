import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { portfolios, resumes } from "@/db/schema";
import { ApiError, ok, parseJson, route } from "@/lib/api";
import { getOwnedPortfolio } from "@/features/portfolio/repo";
import { portfolioPatchSchema } from "@/schemas/portfolio";

export const dynamic = "force-dynamic";

type P = { id: string };

export const GET = route<P>({}, async ({ user, params }) => {
  const p = await getOwnedPortfolio(user.id, params.id);
  return ok({ id: p.id, title: p.title, slug: p.slug, templateId: p.templateId, content: p.content, design: p.design, status: p.status, updatedAt: p.updatedAt });
});

export const PATCH = route<P>({}, async ({ req, user, params }) => {
  const existing = await getOwnedPortfolio(user.id, params.id);
  const input = await parseJson(req, portfolioPatchSchema);
  if (input.content?.resumeId && input.content.resumeId !== existing.content.resumeId) {
    const [resume] = await db
      .select({ id: resumes.id })
      .from(resumes)
      .where(and(eq(resumes.id, input.content.resumeId), eq(resumes.userId, user.id), isNotNull(resumes.fileData)))
      .limit(1);
    if (!resume) throw new ApiError(404, "The selected resume file is no longer available.", "resume_not_found");
  }
  const publishing = input.status === "published" && existing.status !== "published";
  const [row] = await db
    .update(portfolios)
    .set({
      ...(input.title !== undefined && { title: input.title }),
      ...(input.templateId !== undefined && { templateId: input.templateId }),
      ...(input.content !== undefined && { contentJson: input.content }),
      ...(input.design !== undefined && { designJson: input.design }),
      ...(input.status !== undefined && { status: input.status, publishedAt: input.status === "published" ? (publishing ? new Date() : existing.publishedAt) : null }),
    })
    .where(and(eq(portfolios.id, params.id), eq(portfolios.userId, user.id)))
    .returning({ updatedAt: portfolios.updatedAt, status: portfolios.status });
  if (!row) throw new ApiError(404, "Portfolio not found.", "not_found");
  return ok({ updatedAt: row.updatedAt, status: row.status });
});

export const DELETE = route<P>({}, async ({ user, params }) => {
  await getOwnedPortfolio(user.id, params.id);
  await db.delete(portfolios).where(and(eq(portfolios.id, params.id), eq(portfolios.userId, user.id)));
  return ok({ deleted: true });
});
