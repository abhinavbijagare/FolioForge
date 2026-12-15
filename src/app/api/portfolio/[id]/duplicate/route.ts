import { ok, route } from "@/lib/api";
import { getOwnedPortfolio, insertPortfolio } from "@/features/portfolio/repo";

export const dynamic = "force-dynamic";

export const POST = route<{ id: string }>({}, async ({ user, params }) => {
  const source = await getOwnedPortfolio(user.id, params.id);
  const copy = await insertPortfolio(user.id, {
    title: `${source.title} (copy)`.slice(0, 100),
    templateId: source.templateId,
    content: source.content,
    design: source.design,
  });
  return ok({ id: copy.id });
});
