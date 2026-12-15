import { ApiError, ok, route } from "@/lib/api";
import { getExportSummary } from "@/features/export/service";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>({}, async ({ user, params }) => {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw new ApiError(404, "Export not found.", "not_found");
  try {
    return ok(await getExportSummary(user.id, params.id));
  } catch {
    throw new ApiError(404, "Export not found.", "not_found");
  }
});
