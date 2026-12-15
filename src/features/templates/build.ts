import { uid } from "@/lib/id";
import { categorizeSkills } from "@/features/ai/skills";
import type { AiCopy } from "@/features/ai/copy";
import type { CandidateProfile } from "@/schemas/profile";
import type { PortfolioContent, SocialLink, TemplateId } from "@/portfolio-kit/types";
import { defaultSections, emptyContent } from "./meta";

/** Maps a reviewed profile + wording into the universal content model. Switching templates never rebuilds this. */
export function buildPortfolioContent(
  profile: CandidateProfile,
  copy: AiCopy,
  templateId: TemplateId,
  mode: "ai" | "heuristic",
): PortfolioContent {
  const base = emptyContent(templateId);
  const projects = profile.projects.filter((p) => p.selected);
  const descriptions = new Map(copy.projectDescriptions.map((p) => [p.name, p.description]));

  const cats = categorizeSkills(profile.skills);
  const groups = [
    { name: "Languages", items: cats.languages },
    { name: "Frameworks & libraries", items: cats.frameworks },
    { name: "Tools & platforms", items: cats.tools },
    { name: cats.languages.length + cats.frameworks.length + cats.tools.length ? "Other skills" : "Skills", items: cats.other },
  ]
    .filter((g) => g.items.length)
    .map((g) => ({ id: uid(), ...g }));

  const socials: SocialLink[] = [
    { label: "GitHub", url: profile.github },
    { label: "LinkedIn", url: profile.linkedin },
    { label: "Website", url: profile.website },
  ]
    .filter((s) => s.url)
    .map((s) => ({ id: uid(), ...s }));

  return {
    ...base,
    personal: {
      fullName: profile.fullName,
      title: profile.title,
      email: profile.email,
      phone: profile.phone,
      location: profile.location,
      website: profile.website,
      avatar: profile.avatar,
    },
    hero: {
      ...base.hero,
      eyebrow: profile.title,
      headline: copy.headline,
      subheadline: copy.subheadline,
      primaryHref: projects.length ? "#pf-projects" : "#pf-contact",
      primaryLabel: projects.length ? "View my work" : "Get in touch",
      secondaryHref: profile.github || "#pf-contact",
      secondaryLabel: profile.github ? "GitHub profile" : "Contact",
    },
    about: { body: copy.about },
    skills: groups,
    experience: profile.experience.map((e) => ({
      id: e.id || uid(),
      company: e.company,
      role: e.role,
      start: e.start,
      end: e.end,
      location: e.location,
      summary: e.description,
      bullets: e.bullets,
    })),
    education: profile.education.map((e) => ({ ...e, id: e.id || uid() })),
    projects: projects.map((p, i) => ({
      id: p.id || uid(),
      name: p.name,
      description: descriptions.get(p.name) || p.description,
      url: p.url,
      repo: p.repo,
      tags: p.tags,
      featured: i < 3,
    })),
    certifications: profile.certifications.map((c) => ({ ...c, id: c.id || uid() })),
    achievements: profile.achievements.map((text) => ({ id: uid(), text })),
    contact: { body: copy.contactBody, availability: "", ctaLabel: "Get in touch" },
    socials,
    sections: defaultSections(templateId),
    meta: { generationMode: mode, aiSections: ["about", "projects"] },
  };
}
