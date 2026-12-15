import "server-only";
import { aiCopySchema, heuristicCopy, type AiCopy } from "./copy";
import { findUngroundedClaims } from "./guard";
import { AiProviderError, getAiProvider } from "./provider";
import type { CandidateProfile, PortfolioGoal } from "@/schemas/profile";

export interface CopyResult {
  copy: AiCopy;
  mode: "ai" | "heuristic";
  warnings: string[];
}

const SYSTEM_PROMPT = `You write portfolio website copy for a real person from facts they supplied.
Hard rules:
- Use ONLY the facts in the JSON the user sends. Never invent employers, job titles, schools, degrees, certifications, awards, metrics, numbers, dates, project names or technologies.
- Never turn uncertain information into fact. If something is missing, leave it out and add a short note to "notes".
- Do not mention any technology that is not listed in the person's skills, projects or experience.
- Write in a natural, specific, first-person voice for "about". No buzzword filler, no superlatives, no emoji.
- projectDescriptions: exactly one entry per provided project, using the exact project name, one or two sentences describing only what the supplied description/tags support. If there is no description, write a neutral line that only mentions the supplied tags.
- recommendedTemplate must be one of the allowed values and fit the person's goal.`;

function factsFor(profile: CandidateProfile) {
  return {
    name: profile.fullName,
    title: profile.title,
    bio: profile.bio,
    location: profile.location,
    skills: profile.skills,
    experience: profile.experience.map((e) => ({ company: e.company, role: e.role, start: e.start, end: e.end, description: e.description, bullets: e.bullets })),
    education: profile.education.map((e) => ({ school: e.school, degree: e.degree, details: e.details })),
    certifications: profile.certifications.map((c) => c.name),
    achievements: profile.achievements,
    projects: profile.projects.filter((p) => p.selected).map((p) => ({ name: p.name, description: p.description, tags: p.tags })),
  };
}

function allText(copy: AiCopy): string {
  return [copy.headline, copy.subheadline, copy.about, copy.contactBody, ...copy.projectDescriptions.map((p) => p.description)].join("\n");
}

/**
 * Generates portfolio wording. The model only writes prose; every structured fact is carried over
 * from the user's reviewed profile. Output is schema-validated and checked for ungrounded claims,
 * and we fall back to deterministic copy (clearly reported) if anything fails.
 */
export async function generatePortfolioCopy(profile: CandidateProfile, goal: PortfolioGoal): Promise<CopyResult> {
  const fallback = heuristicCopy(profile, goal);
  const provider = getAiProvider();
  if (!provider) {
    return {
      copy: fallback,
      mode: "heuristic",
      warnings: ["AI is not configured on this server (OPENAI_API_KEY), so wording was assembled from your facts without a language model."],
    };
  }

  const facts = factsFor(profile);
  const sourceText = JSON.stringify(facts);
  const projectNames = new Set(facts.projects.map((p) => p.name));
  let feedback = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const copy = await provider.generateJson({
        system: SYSTEM_PROMPT,
        user: `Portfolio goal: ${goal}\nFacts:\n${sourceText}${feedback}`,
        schemaName: "portfolio_copy",
        schema: aiCopySchema,
      });
      const issues = findUngroundedClaims(allText(copy), sourceText);
      if (issues.length === 0) {
        return {
          copy: {
            ...copy,
            projectDescriptions: copy.projectDescriptions.filter((p) => projectNames.has(p.name)),
          },
          mode: "ai",
          warnings: [],
        };
      }
      feedback = `\n\nYour previous answer contained unverifiable claims. Remove them: ${issues.slice(0, 8).join("; ")}.`;
    } catch (error) {
      if (error instanceof AiProviderError && error.kind !== "invalid_output") {
        return { copy: fallback, mode: "heuristic", warnings: [`${error.message} Used fact-based wording instead.`] };
      }
      feedback = "\n\nYour previous answer was invalid. Return only valid JSON for the schema.";
    }
  }
  return {
    copy: fallback,
    mode: "heuristic",
    warnings: ["The AI draft included claims that were not in your information, so it was discarded and fact-based wording was used instead."],
  };
}
