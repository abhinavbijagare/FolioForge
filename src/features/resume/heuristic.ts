import { uid } from "@/lib/id";
import { detectKnownTech } from "@/features/ai/skills";
import type { CandidateProfile } from "@/schemas/profile";

type SectionKey = "summary" | "experience" | "education" | "skills" | "projects" | "certifications" | "achievements";

const HEADINGS: Record<SectionKey, RegExp> = {
  summary: /^(professional\s+)?(summary|profile|objective|about(\s+me)?)$/i,
  experience: /^(work\s+|professional\s+|relevant\s+)?(experience|employment(\s+history)?|work\s+history|internships?)$/i,
  education: /^(education|academic(\s+background)?|qualifications)$/i,
  skills: /^(technical\s+|key\s+|core\s+)?(skills|technologies|competencies|tech\s+stack)$/i,
  projects: /^(personal\s+|academic\s+|selected\s+|key\s+)?projects$/i,
  certifications: /^(licenses?\s*(&|and)\s*)?(certifications?|licenses?|courses)$/i,
  achievements: /^(achievements?|awards?(\s*(&|and)\s*honou?rs)?|honou?rs|accomplishments)$/i,
};

const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const DATE = `(?:${MONTH}\\s+\\d{4}|\\d{1,2}\\/\\d{4}|\\d{4})`;
const RANGE = new RegExp(`(${DATE})\\s*(?:-|–|—|to)\\s*(present|current|now|${DATE})`, "i");
const BULLET = /^[•\-*▪●◦·➢]\s*/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(\+?\d[\d\s().-]{7,}\d)/;
const SCHOOL = /(university|college|institute|school|academy|polytechnic)/i;
const DEGREE = /(bachelor|master|b\.?\s?(tech|sc|e|a|s)\b|m\.?\s?(tech|sc|e|a|s)\b|ph\.?d|diploma|associate|degree|b\.?eng|m\.?eng|mba)/i;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

function headingOf(line: string): SectionKey | null {
  const t = line.replace(/[:\s]+$/, "").trim();
  if (!t || t.length > 40) return null;
  for (const [key, re] of Object.entries(HEADINGS) as [SectionKey, RegExp][]) if (re.test(t)) return key;
  return null;
}

function splitHeader(header: string): [string, string] {
  const h = clean(header);
  for (const sep of [/\s+at\s+/i, /\s+[|–—]\s+/, /\s+-\s+/, /,\s+/]) {
    const parts = h.split(sep);
    if (parts.length >= 2) return [parts[0].trim(), parts.slice(1).join(", ").trim()];
  }
  return [h, ""];
}

function parseExperience(lines: string[]): CandidateProfile["experience"] {
  const out: CandidateProfile["experience"] = [];
  let current: CandidateProfile["experience"][number] | null = null;
  let prevLine = "";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const range = RANGE.exec(line);
    if (range) {
      let header = clean(line.replace(RANGE, "").replace(/[|,–—\-()]+\s*$/g, "").replace(/^[|,–—\-()]+\s*/g, ""));
      if (!header && prevLine) {
        header = prevLine;
        if (current) {
          if (current.description === prevLine) current.description = "";
          else if (current.bullets[current.bullets.length - 1] === prevLine) current.bullets.pop();
        }
      }
      const [role, company] = splitHeader(header);
      current = { id: uid(), role, company, start: range[1], end: /present|current|now/i.test(range[2]) ? "Present" : range[2], location: "", description: "", bullets: [] };
      out.push(current);
    } else if (current) {
      if (BULLET.test(line)) current.bullets.push(clean(line.replace(BULLET, "")));
      else if (!current.company && line.length < 70 && !current.bullets.length) current.company = clean(line);
      else if (current.bullets.length) current.bullets[current.bullets.length - 1] += ` ${clean(line)}`;
      else current.description = clean(`${current.description} ${line}`);
    }
    prevLine = line;
  }
  return out;
}

function parseEducation(lines: string[]): CandidateProfile["education"] {
  const out: CandidateProfile["education"] = [];
  let current: CandidateProfile["education"][number] | null = null;
  for (const raw of lines) {
    const line = clean(raw.replace(BULLET, ""));
    if (!line) continue;
    const range = RANGE.exec(line);
    const years = range ? [range[1], range[2]] : (line.match(/\b(19|20)\d{2}\b/g) ?? []);
    const text = clean(line.replace(RANGE, "").replace(/\b(19|20)\d{2}\b/g, "").replace(/[|,–—\-()]+\s*$/g, ""));
    if (SCHOOL.test(text) || !current) {
      current = { id: uid(), school: text, degree: "", start: years[0] ?? "", end: years[1] ?? "", details: "" };
      out.push(current);
    } else if (DEGREE.test(text) && !current.degree) {
      current.degree = text;
      if (years.length) [current.start, current.end] = [current.start || years[0], current.end || years[years.length - 1]];
    } else if (text) {
      current.details = clean(`${current.details} ${text}`);
      if (years.length && !current.end) current.end = years[years.length - 1];
    }
  }
  return out.filter((e) => e.school || e.degree);
}

function parseProjects(lines: string[]): CandidateProfile["projects"] {
  const out: CandidateProfile["projects"] = [];
  let current: CandidateProfile["projects"][number] | null = null;
  let lastWasBullet = true;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      lastWasBullet = true;
      continue;
    }
    const isBullet = BULLET.test(line);
    if (!isBullet && line.length <= 90 && (lastWasBullet || !current)) {
      const [name, rest] = splitHeader(line.replace(/https?:\/\/\S+/g, "").trim());
      current = { id: uid(), name: name || line, description: rest, url: "", repo: /https?:\/\/\S+/.exec(line)?.[0] ?? "", tags: [], stars: 0, source: "resume", selected: true };
      out.push(current);
      lastWasBullet = false;
      continue;
    }
    if (current) {
      current.description = clean(`${current.description} ${line.replace(BULLET, "")}`);
      lastWasBullet = isBullet;
    }
  }
  for (const p of out) p.tags = detectKnownTech(`${p.name} ${p.description}`).slice(0, 8);
  return out;
}

/** Best-effort, rule-based resume parser. Everything it returns must be reviewed by the user. */
export function parseResumeText(text: string): Partial<CandidateProfile> {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.replace(/\t/g, " ").trim());
  const sections: Record<SectionKey | "header", string[]> = { header: [], summary: [], experience: [], education: [], skills: [], projects: [], certifications: [], achievements: [] };
  let active: SectionKey | "header" = "header";
  for (const line of lines) {
    const h = headingOf(line);
    if (h) active = h;
    else sections[active].push(line);
  }

  const header = sections.header.filter(Boolean);
  const headerText = header.join("\n");
  const email = EMAIL.exec(text)?.[0] ?? "";
  const phone = PHONE.exec(headerText)?.[0]?.trim() ?? "";
  const github = /(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i.exec(text)?.[0] ?? "";
  const linkedin = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?(?:www\.)?linkedin\.com\/in\/[\w%-]+/i.exec(text)?.[0] ?? "";
  const website = (headerText.match(/(?:https?:\/\/)?(?:www\.)?[\w-]+\.[a-z]{2,}(?:\/\S*)?/gi) ?? []).find((u) => !/github|linkedin|@/i.test(u) && !EMAIL.test(u)) ?? "";

  const isContact = (l: string) => EMAIL.test(l) || /https?:|www\.|linkedin|github/i.test(l) || (PHONE.test(l) && /\d{7,}/.test(l.replace(/\D/g, "")));
  const candidates = header.filter((l) => !isContact(l));
  const name = candidates.find((l) => /^[\p{L}][\p{L}.'’ -]{2,60}$/u.test(l) && l.split(/\s+/).length <= 4) ?? "";
  const title = candidates.find((l) => l !== name && l.length <= 70) ?? "";

  const skillLines = sections.skills.filter(Boolean).map((l) => l.replace(BULLET, "").replace(/^[^:]{1,30}:\s*/, ""));
  const skills = [...new Set(skillLines.flatMap((l) => l.split(/[,•|·;]|\s{2,}/)).map((s) => clean(s)).filter((s) => s.length > 0 && s.length <= 40))].slice(0, 80);

  const clist = (lines2: string[]) => lines2.map((l) => clean(l.replace(BULLET, ""))).filter(Boolean);
  return {
    fullName: name,
    title,
    bio: clean(sections.summary.join(" ")),
    email,
    phone,
    github,
    linkedin,
    website,
    skills,
    experience: parseExperience(sections.experience),
    education: parseEducation(sections.education),
    projects: parseProjects(sections.projects),
    certifications: clist(sections.certifications).map((name2) => ({ id: uid(), name: name2.replace(/\b(19|20)\d{2}\b/, "").trim() || name2, issuer: "", date: /\b(19|20)\d{2}\b/.exec(name2)?.[0] ?? "", url: "" })),
    achievements: clist(sections.achievements),
  };
}
