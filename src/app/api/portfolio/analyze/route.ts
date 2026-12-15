import { z } from "zod";
import { ok, parseJson, route } from "@/lib/api";
import { mergeSources } from "@/features/ai/normalize";
import { candidateProfileSchema } from "@/schemas/profile";
import type { GithubImport } from "@/features/github/types";

export const dynamic = "force-dynamic";

const partial = candidateProfileSchema.partial();

const schema = z.object({
  github: z.custom<GithubImport>((v) => typeof v === "object" && v !== null && Array.isArray((v as GithubImport).repos)).nullish(),
  selectedRepos: z.array(z.string().max(120)).max(80).optional(),
  resume: partial.nullish(),
  linkedin: partial.nullish(),
  manual: partial.nullish(),
});

/** Normalises every import source into one reviewable profile. Deterministic: no AI, no invention. */
export const POST = route({ limit: { name: "analyze", max: 60, windowMs: 10 * 60_000 } }, async ({ req }) => {
  const input = await parseJson(req, schema);
  return ok({ profile: mergeSources(input) });
});
