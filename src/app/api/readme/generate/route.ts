import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { readmes } from "@/db/schema";
import { ok, parseJson, route } from "@/lib/api";
import { getOwnedPortfolio } from "@/features/portfolio/repo";
import { README_SECTION_IDS, generateReadme, type ReadmeOptions } from "@/features/readme/generate";

export const dynamic = "force-dynamic";

const optionsSchema = z.object({
  style: z.enum(["classic", "minimal", "detailed"]),
  skillBadges: z.boolean(),
  githubUsername: z.string().max(60),
  sections: z.object(Object.fromEntries(README_SECTION_IDS.map((id) => [id, z.boolean()])) as Record<(typeof README_SECTION_IDS)[number], z.ZodBoolean>),
});

const schema = z.object({
  portfolioId: z.string().uuid(),
  options: optionsSchema,
  /** Regenerate only these sections inside `markdown`, leaving the rest untouched. */
  only: z.array(z.enum(README_SECTION_IDS)).optional(),
  markdown: z.string().max(100_000).optional(),
  save: z.boolean().default(true),
});

export const POST = route({ limit: { name: "readme", max: 60, windowMs: 10 * 60_000 } }, async ({ req, user }) => {
  const input = await parseJson(req, schema);
  const portfolio = await getOwnedPortfolio(user.id, input.portfolioId);
  const options: ReadmeOptions = input.options;
  const markdown = generateReadme(portfolio.content, options, input.only, input.markdown);
  let id: string | null = null;
  if (input.save) {
    const [row] = await db
      .insert(readmes)
      .values({ userId: user.id, portfolioId: portfolio.id, markdownContent: markdown, style: options.style, optionsJson: options })
      .onConflictDoUpdate({ target: readmes.portfolioId, set: { markdownContent: markdown, style: options.style, optionsJson: options, updatedAt: new Date() } })
      .returning({ id: readmes.id });
    id = row.id;
  } else {
    const [row] = await db.select({ id: readmes.id }).from(readmes).where(eq(readmes.portfolioId, portfolio.id)).limit(1);
    id = row?.id ?? null;
  }
  return ok({ id, markdown });
});
