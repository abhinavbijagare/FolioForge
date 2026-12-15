import { z } from "zod";
import { ok, parseJson, route } from "@/lib/api";
import { emptyDesignedPortfolio } from "@/features/portfolio/defaults";
import { insertPortfolio, listPortfolios } from "@/features/portfolio/repo";
import { templateIdSchema } from "@/schemas/portfolio";

export const dynamic = "force-dynamic";

export const GET = route({}, async ({ req, user }) => {
  const url = new URL(req.url);
  const query = z
    .object({
      q: z.string().max(100).optional(),
      sort: z.enum(["updated", "created", "title"]).default("updated"),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(9),
    })
    .parse(Object.fromEntries(url.searchParams));
  return ok(await listPortfolios(user.id, query));
});

export const POST = route({}, async ({ req, user }) => {
  const input = await parseJson(req, z.object({ title: z.string().trim().min(1).max(100), templateId: templateIdSchema.default("developer-pro") }));
  const { content, design } = emptyDesignedPortfolio(input.templateId, user.fullName, user.email);
  const created = await insertPortfolio(user.id, { title: input.title, templateId: input.templateId, content, design });
  return ok({ id: created.id });
});
