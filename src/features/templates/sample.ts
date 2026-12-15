import { defaultSections, emptyContent } from "./meta";
import type { PortfolioContent, TemplateId } from "@/portfolio-kit/types";

/** Clearly fictional demo content used only for template previews and the marketing site. */
export function sampleContent(templateId: TemplateId): PortfolioContent {
  const c = emptyContent(templateId);
  return {
    ...c,
    personal: { fullName: "Jordan Avery", title: "Full-stack developer", email: "jordan@example.com", phone: "", location: "Lisbon, Portugal", website: "https://example.com", avatar: "" },
    hero: {
      ...c.hero,
      eyebrow: "Sample portfolio",
      headline: templateId === "creative" ? "Jordan builds things for the web" : "Hi, I'm Jordan Avery",
      subheadline: "Full-stack developer who enjoys clear interfaces, typed APIs and small, well-tested tools.",
      secondaryHref: "https://github.com",
      secondaryLabel: "GitHub profile",
    },
    about: { body: "This is sample content showing how a generated portfolio reads. Your own page is written from the facts you import and review — nothing is invented.\n\nUse this space for a short, honest introduction in your own voice." },
    skills: [
      { id: "s1", name: "Languages", items: ["TypeScript", "Python", "SQL"] },
      { id: "s2", name: "Frameworks & libraries", items: ["React", "Next.js", "Node.js"] },
      { id: "s3", name: "Tools & platforms", items: ["Docker", "PostgreSQL", "GitHub"] },
    ],
    experience: [
      { id: "e1", company: "Example Studio", role: "Software developer", start: "2022", end: "Present", location: "Remote", summary: "Sample role description.", bullets: ["Built and maintained customer-facing web features", "Reviewed pull requests and wrote documentation"] },
      { id: "e2", company: "Sample Labs", role: "Junior developer", start: "2020", end: "2022", location: "Lisbon", summary: "", bullets: ["Worked on internal tooling"] },
    ],
    education: [{ id: "ed1", school: "Example University", degree: "BSc Computer Science", start: "2016", end: "2020", details: "" }],
    projects: [
      { id: "p1", name: "task-runner", description: "A small command-line tool for running tasks in parallel.", url: "", repo: "https://github.com", tags: ["TypeScript", "CLI"], featured: true },
      { id: "p2", name: "notes-api", description: "A typed REST API for storing notes, with tests.", url: "", repo: "https://github.com", tags: ["Node.js", "PostgreSQL"], featured: true },
      { id: "p3", name: "design-tokens", description: "A tiny library for generating CSS variables from JSON.", url: "", repo: "https://github.com", tags: ["TypeScript"], featured: false },
    ],
    certifications: [{ id: "c1", name: "Sample certification", issuer: "Example Institute", date: "2023", url: "" }],
    achievements: [{ id: "a1", text: "Sample achievement entry" }],
    services: [
      { id: "sv1", title: "Web development", description: "Websites and web apps built to last." },
      { id: "sv2", title: "API design", description: "Clear, documented, typed APIs." },
    ],
    contact: { body: "Have a question or a project in mind? I'd love to hear about it.", availability: "Open to new opportunities", ctaLabel: "Get in touch" },
    socials: [
      { id: "so1", label: "GitHub", url: "https://github.com" },
      { id: "so2", label: "LinkedIn", url: "https://linkedin.com" },
    ],
    sections: defaultSections(templateId),
    meta: { generationMode: "manual", aiSections: [] },
  };
}
