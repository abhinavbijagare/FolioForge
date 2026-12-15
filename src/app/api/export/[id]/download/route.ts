import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { exportJobs } from "@/db/schema";
import { ApiError, route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>({}, async ({ user, params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new ApiError(404, "Export not found.", "not_found");
  const [row] = await db
    .select({ data: exportJobs.zipData, name: exportJobs.fileName, status: exportJobs.status })
    .from(exportJobs)
    .where(and(eq(exportJobs.id, params.id), eq(exportJobs.userId, user.id)))
    .limit(1);
  if (!row || row.status !== "succeeded" || !row.data) throw new ApiError(404, "This export is not available for download.", "not_found");
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${(row.name ?? "portfolio.zip").replace(/[^\w.-]/g, "_")}"`,
      "Cache-Control": "private, no-store",
    },
  });
});
