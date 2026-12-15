import { categorizeSkills } from "@/features/ai/skills";
import type { PortfolioContent } from "@/portfolio-kit/types";
import { safeUrl } from "@/portfolio-kit/utils";

export const README_SECTION_IDS = ["intro", "about", "skills", "experience", "projects", "links", "contact", "stats"] as const;
export type ReadmeSectionId = (typeof README_SECTION_IDS)[number];
export type ReadmeStyle = "classic" | "minimal" | "detailed";

export const README_SECTION_LABELS: Record<ReadmeSectionId, string> = {
  intro: "Introduction",
  about: "Professional summary",
  skills: "Skills & tools",
  experience: "Experience",
  projects: "Featured projects",
  links: "Profile links",
  contact: "Contact",
  stats: "GitHub stats card (external widget)",
};

export interface ReadmeOptions {
  style: ReadmeStyle;
  sections: Record<ReadmeSectionId, boolean>;
  /** Render skills as shields.io badges instead of plain lists. */
  skillBadges: boolean;
  githubUsername: string;
}

export function defaultReadmeOptions(githubUsername = ""): ReadmeOptions {
  return {
    style: "classic",
    skillBadges: false,
    githubUsername,
    sections: { intro: true, about: true, skills: true, experience: false, projects: true, links: true, contact: true, stats: false },
  };
}

export function githubUsernameFromUrl(url: string): string {
  return /github\.com\/([\w-]+)/i.exec(url)?.[1] ?? "";
}

const badge = (label: string) => {
  const esc = label.replace(/-/g, "--").replace(/_/g, "__").replace(/\s+/g, "_");
  return `![${label}](https://img.shields.io/badge/${encodeURIComponent(esc)}-1f2937?style=flat-square)`;
};

const mdEscape = (s: string) => s.replace(/([\\`*_{}[\]<>#|])/g, "\\$1");
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

function skillsBlock(c: PortfolioContent, o: ReadmeOptions): string {
  const all = c.skills.flatMap((g) => g.items);
  if (!all.length) return "";
  if (o.skillBadges) return all.map(badge).join(" ");
  const cats = categorizeSkills(all);
  const rows: [string, string[]][] = [
    ["Languages", cats.languages],
    ["Frameworks & libraries", cats.frameworks],
    ["Tools & platforms", cats.tools],
    ["Other", cats.other],
  ];
  const filled = rows.filter(([, items]) => items.length);
  if (o.style === "minimal") return all.map(mdEscape).join(" · ");
  return filled.map(([label, items]) => `- **${label}:** ${items.map(mdEscape).join(", ")}`).join("\n");
}

export function buildReadmeSection(id: ReadmeSectionId, c: PortfolioContent, o: ReadmeOptions): string {
  const p = c.personal;
  switch (id) {
    case "intro": {
      const lines = [`# Hi, I'm ${mdEscape(p.fullName || "there")}`];
      if (p.title) lines.push(`**${mdEscape(p.title)}**${p.location ? ` · ${mdEscape(p.location)}` : ""}`);
      if (c.hero.subheadline && o.style !== "minimal") lines.push(mdEscape(oneLine(c.hero.subheadline)));
      return lines.join("\n\n");
    }
    case "about":
      return c.about.body.trim() ? `## About me\n\n${c.about.body.trim().split(/\n{2,}/).map(mdEscape).join("\n\n")}` : "";
    case "skills": {
      const body = skillsBlock(c, o);
      return body ? `## Skills & tools\n\n${body}` : "";
    }
    case "experience": {
      if (!c.experience.length) return "";
      const items = c.experience.map((e) => `- **${mdEscape(e.role)}**${e.company ? ` — ${mdEscape(e.company)}` : ""}${e.start ? ` (${[e.start, e.end].filter(Boolean).join(" – ")})` : ""}`);
      return `## Experience\n\n${items.join("\n")}`;
    }
    case "projects": {
      const projects = c.projects.filter((x) => x.name);
      if (!projects.length) return "";
      if (o.style === "detailed") {
        const rows = projects.map((x) => {
          const link = safeUrl(x.repo) || safeUrl(x.url);
          const name = link ? `[${mdEscape(x.name)}](${link})` : mdEscape(x.name);
          return `| ${name} | ${mdEscape(oneLine(x.description)) || "—"} | ${x.tags.slice(0, 4).map(mdEscape).join(", ") || "—"} |`;
        });
        return `## Featured projects\n\n| Project | Description | Stack |\n| --- | --- | --- |\n${rows.join("\n")}`;
      }
      const items = projects.map((x) => {
        const link = safeUrl(x.repo) || safeUrl(x.url);
        const name = link ? `[${mdEscape(x.name)}](${link})` : `**${mdEscape(x.name)}**`;
        return o.style === "minimal" ? `- ${name}` : `- ${name}${x.description ? ` — ${mdEscape(oneLine(x.description))}` : ""}`;
      });
      return `## Featured projects\n\n${items.join("\n")}`;
    }
    case "links": {
      const links = c.socials.filter((s) => safeUrl(s.url));
      return links.length ? `## Find me online\n\n${links.map((s) => `- [${mdEscape(s.label || s.url)}](${safeUrl(s.url)})`).join("\n")}` : "";
    }
    case "contact":
      return p.email ? `## Contact\n\nEmail: [${p.email}](mailto:${p.email})` : "";
    case "stats": {
      const u = o.githubUsername.trim();
      if (!/^[\w-]{1,39}$/.test(u)) return "";
      return `## GitHub stats\n\n![${u}'s GitHub stats](https://github-readme-stats.vercel.app/api?username=${u}&show_icons=true&hide_border=true)`;
    }
  }
}

const startMarker = (id: string) => `<!-- pf:start:${id} -->`;
const endMarker = (id: string) => `<!-- pf:end:${id} -->`;
const wrap = (id: ReadmeSectionId, body: string) => `${startMarker(id)}\n${body}\n${endMarker(id)}`;

/**
 * Builds the README. When `only` and `existing` are provided, just those sections are regenerated
 * in place so manual edits in other sections are preserved.
 */
export function generateReadme(c: PortfolioContent, o: ReadmeOptions, only?: ReadmeSectionId[], existing?: string): string {
  const enabled = README_SECTION_IDS.filter((id) => o.sections[id]);
  if (only && existing) {
    let md = existing;
    for (const id of only) {
      const body = o.sections[id] ? buildReadmeSection(id, c, o) : "";
      const re = new RegExp(`${startMarker(id)}[\\s\\S]*?${endMarker(id)}`);
      if (re.test(md)) md = md.replace(re, () => (body ? wrap(id, body) : ""));
      else if (body) md = `${md.trimEnd()}\n\n${wrap(id, body)}`;
    }
    return `${md.replace(/\n{3,}/g, "\n\n").trim()}\n`;
  }
  const parts = enabled.map((id) => ({ id, body: buildReadmeSection(id, c, o) })).filter((x) => x.body);
  return `${parts.map((x) => wrap(x.id, x.body)).join("\n\n")}\n`;
}
