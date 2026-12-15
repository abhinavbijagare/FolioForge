import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { portfolios, resumes } from "@/db/schema";
import { resumeDownloadResponse } from "@/features/resume/download";
import { toRecord } from "@/features/portfolio/repo";
import { ApiError, route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route<{ slug: string }>({ auth: false }, async ({ params }) => {
  const [portfolio] = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.slug, params.slug), eq(portfolios.status, "published")))
    .limit(1);
  if (!portfolio) throw new ApiError(404, "Resume not found.", "not_found");

  const content = toRecord(portfolio).content;
  const resumeId = content.resumeDownloadEnabled ? content.resumeId : undefined;
  if (!resumeId) throw new ApiError(404, "Resume not found.", "not_found");

  const [resume] = await db
    .select({ fileName: resumes.fileName, fileData: resumes.fileData })
    .from(resumes)
    .where(and(eq(resumes.id, resumeId), eq(resumes.userId, portfolio.userId)))
    .limit(1);
  if (!resume?.fileData) throw new ApiError(404, "Resume not found.", "not_found");
  return resumeDownloadResponse(resume.fileName, resume.fileData);
});
