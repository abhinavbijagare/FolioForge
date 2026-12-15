import { z } from "zod";
import { ApiError, parseJson, route } from "@/lib/api";
import { getCapabilities } from "@/lib/env";
import { buildProjectFiles } from "@/features/export/files";
import { verifyProjectBuild } from "@/features/export/service";
import { validateProject } from "@/features/export/validate";
import { createZip } from "@/features/export/zip";
import { slugify } from "@/lib/id";
import { contentSchema, designSchema, templateIdSchema } from "@/schemas/portfolio";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export const POST = route({ auth: false, limit: { name: "local-export", max: 15, windowMs: 60 * 60_000 } }, async ({ req }) => {
  const input = await parseJson(req, z.object({
    title: z.string().max(200),
    templateId: templateIdSchema,
    content: contentSchema,
    design: designSchema,
  }));

  const { files, slug } = await buildProjectFiles(input);
  const validation = validateProject(files);
  if (!validation.ok) throw new ApiError(400, `Export validation failed: ${validation.errors.slice(0, 3).join("; ")}`, "export_validation");
  if (getCapabilities().verifyExportBuild) await verifyProjectBuild(files);

  const zip = await createZip(files, `${slug}-portfolio`);
  const filename = `${slugify(input.content.personal.fullName || input.title)}-portfolio.zip`;
  return new Response(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
});
