import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { resumes } from "@/db/schema";
import { resumeDownloadResponse } from "@/features/resume/download";
import { ApiError, route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>({}, async ({ user, params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new ApiError(404, "Resume not found.", "not_found");
  const [resume] = await db
    .select({ fileName: resumes.fileName, fileData: resumes.fileData })
    .from(resumes)
    .where(and(eq(resumes.id, params.id), eq(resumes.userId, user.id)))
    .limit(1);
  if (!resume?.fileData) throw new ApiError(404, "Resume file not found.", "not_found");
  return resumeDownloadResponse(resume.fileName, resume.fileData);
});
