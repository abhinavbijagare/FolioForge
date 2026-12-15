import { z } from "zod";
import { ok, parseJson, route } from "@/lib/api";
import { runExport } from "@/features/export/service";
import { getOwnedPortfolio } from "@/features/portfolio/repo";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export const POST = route({ limit: { name: "export", max: 15, windowMs: 60 * 60_000 } }, async ({ req, user }) => {
  const { portfolioId } = await parseJson(req, z.object({ portfolioId: z.string().uuid() }));
  const portfolio = await getOwnedPortfolio(user.id, portfolioId);
  return ok(await runExport(user.id, portfolio));
});
