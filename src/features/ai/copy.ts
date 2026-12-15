import { z } from "zod";
import { TEMPLATE_IDS, type TemplateId } from "@/portfolio-kit/types";
import { recommendTemplate } from "@/features/templates/meta";
import type { CandidateProfile, PortfolioGoal } from "@/schemas/profile";

/** Everything the language model is allowed to write. Facts (jobs, schools, certificates) never come from it. */
export const aiCopySchema = z.object({
  headline: z.string().describe("Short hero headline, max 12 words, no invented claims"),
  subheadline: z.string().describe("One or two sentences under the headline"),
  about: z.string().describe("2-3 short paragraphs of about text in first person, grounded in the provided facts only"),
  contactBody: z.string().describe("One or two sentences inviting the visitor to get in touch"),
  projectDescriptions: z.array(z.object({ name: z.string(), description: z.string() })).describe("One entry per provided project, using the exact project name"),
  recommendedTemplate: z.enum(TEMPLATE_IDS),
  notes: z.array(z.string()).describe("Missing information the user should consider adding"),
});
export type AiCopy = z.infer<typeof aiCopySchema>;

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Deterministic, strictly factual copy used when no AI provider is configured or the AI output fails validation. */
export function heuristicCopy(profile: CandidateProfile, goal: PortfolioGoal): AiCopy {
  const projects = profile.projects.filter((p) => p.selected);
  const name = profile.fullName || "there";
  const topSkills = profile.skills.slice(0, 6);

  const paragraphs: string[] = [];
  if (profile.bio) paragraphs.push(profile.bio);
  else {
    const intro = [
      profile.title ? `${profile.fullName || "I"} ${profile.fullName ? "is" : "am"} a ${profile.title.toLowerCase()}` : "",
      profile.location ? `based in ${profile.location}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    if (intro) paragraphs.push(`${intro}.`);
  }
  if (topSkills.length) paragraphs.push(`Technologies and skills include ${joinList(topSkills)}.`);
  if (projects.length) paragraphs.push(`Selected work includes ${joinList(projects.slice(0, 3).map((p) => p.name))}.`);

  const notes: string[] = [];
  if (!profile.bio) notes.push("Add a short biography so the About section uses your own words.");
  if (!profile.experience.length && goal !== "student") notes.push("No work experience was provided, so that section will stay empty.");
  if (!projects.length) notes.push("No projects are selected. Choose repositories or add projects manually.");
  if (!profile.email) notes.push("Add an email address so visitors can contact you.");

  return {
    headline: profile.fullName ? `Hi, I'm ${profile.fullName}` : "Welcome to my portfolio",
    subheadline: [profile.title, profile.location ? `based in ${profile.location}` : ""].filter(Boolean).join(" · ") || `Portfolio of ${name}`,
    about: paragraphs.join("\n\n"),
    contactBody: `Have a question or want to work together? Send ${firstName(profile.fullName) || "me"} a message.`,
    projectDescriptions: projects.map((p) => ({
      name: p.name,
      description: p.description || (p.tags.length ? `Built with ${joinList(p.tags.slice(0, 4))}.` : ""),
    })),
    recommendedTemplate: recommendTemplate(goal) satisfies TemplateId,
    notes,
  };
}
