import { and, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { importedSources, profiles, resumes } from "@/db/schema";
import { ApiError, ok, parseJson, route } from "@/lib/api";
import { generatePortfolioCopy } from "@/features/ai/pipeline";
import { DESIGN_FOR } from "@/features/portfolio/defaults";
import { insertPortfolio } from "@/features/portfolio/repo";
import { buildPortfolioContent } from "@/features/templates/build";
import { recommendTemplate } from "@/features/templates/meta";
import { templateIdSchema } from "@/schemas/portfolio";
import { PORTFOLIO_GOALS, candidateProfileSchema } from "@/schemas/profile";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const schema = z.object({
  profile: candidateProfileSchema,
  goal: z.enum(PORTFOLIO_GOALS),
  templateId: z.union([templateIdSchema, z.literal("auto")]),
  linkedinUrl: z.string().max(300).optional(),
  resumeId: z.string().uuid().optional(),
});

export const POST = route({ limit: { name: "generate", max: 10, windowMs: 10 * 60_000 } }, async ({ req, user }) => {
  const input = await parseJson(req, schema);
  if (input.resumeId) {
    const [resume] = await db
      .select({ id: resumes.id })
      .from(resumes)
      .where(and(eq(resumes.id, input.resumeId), eq(resumes.userId, user.id), isNotNull(resumes.fileData)))
      .limit(1);
    if (!resume) throw new ApiError(404, "The selected resume file is no longer available.", "resume_not_found");
  }
  const { copy, mode, warnings } = await generatePortfolioCopy(input.profile, input.goal);
  const templateId = input.templateId === "auto" ? copy.recommendedTemplate ?? recommendTemplate(input.goal) : input.templateId;
  const content = buildPortfolioContent(input.profile, copy, templateId, mode);
  if (input.resumeId) content.resumeId = input.resumeId;
  const title = input.profile.fullName ? `${input.profile.fullName}'s portfolio` : "My portfolio";
  const created = await insertPortfolio(user.id, { title, templateId, content, design: DESIGN_FOR(templateId) });

  await db.insert(importedSources).values({ userId: user.id, sourceType: "manual", metadataJson: { portfolioId: created.id, goal: input.goal, provenance: input.profile.provenance } });
  // Fill blank account-profile fields from the reviewed data and mark onboarding done.
  const [existing] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
  if (existing) {
    const p = input.profile;
    await db
      .update(profiles)
      .set({
        fullName: existing.fullName || p.fullName,
        professionalTitle: existing.professionalTitle || p.title,
        biography: existing.biography || p.bio,
        location: existing.location || p.location,
        website: existing.website || p.website,
        githubUrl: existing.githubUrl || p.github,
        linkedinUrl: existing.linkedinUrl || input.linkedinUrl || p.linkedin,
        onboardedAt: existing.onboardedAt ?? new Date(),
      })
      .where(eq(profiles.userId, user.id));
  }
  return ok({ id: created.id, templateId, mode, warnings, notes: copy.notes });
});
