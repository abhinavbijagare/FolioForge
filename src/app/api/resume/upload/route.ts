import { db } from "@/db";
import { importedSources, resumes } from "@/db/schema";
import { ApiError, fail, ok, route } from "@/lib/api";
import { parseResume } from "@/features/resume/process";
import { MAX_RESUME_BYTES, validateResumeFile } from "@/features/resume/validate";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Multipart upload: validates and parses in memory, then stores the original for optional portfolio downloads. */
export const POST = route({ limit: { name: "resume-upload", max: 10, windowMs: 10 * 60_000 } }, async ({ req, user }) => {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_RESUME_BYTES + 64 * 1024) throw new ApiError(413, "The file is larger than 5 MB.", "too_large");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "Could not read the upload. Please try again.", "bad_upload");
  }
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Choose a PDF or DOCX file to upload.", "no_file");

  const buffer = Buffer.from(await file.arrayBuffer());
  const check = validateResumeFile({ name: file.name, size: buffer.length, type: file.type }, buffer.subarray(0, 8));
  if (!check.ok) throw new ApiError(415, check.message, "invalid_file");

  let result: Awaited<ReturnType<typeof parseResume>>;
  try {
    result = await parseResume(buffer, check.kind);
  } catch (error) {
    if (error instanceof Error && error.message === "NO_TEXT") {
      return fail(422, "We couldn't find readable text in this file. It may be a scanned image — try a text-based PDF or DOCX, or enter details manually.", "no_text");
    }
    return fail(422, "We couldn't read this file. It may be corrupted or password-protected.", "parse_failed");
  }

  const safeName = file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120);
  const [row] = await db
    .insert(resumes)
    .values({ userId: user.id, fileData: buffer, fileName: safeName, fileSize: buffer.length, parseMode: result.mode, parsedContentJson: result.parsed })
    .returning({ id: resumes.id });
  await db.insert(importedSources).values({ userId: user.id, sourceType: "resume", sourceUrl: "", metadataJson: { resumeId: row.id, mode: result.mode } });
  return ok({ id: row.id, fileName: safeName, mode: result.mode, parsed: result.parsed });
});
