import { uid } from "@/lib/id";
import type { PortfolioContent, ProjectItem, SectionType } from "@/portfolio-kit/types";
import { SECTION_TITLES } from "@/features/templates/meta";
import type { CandidateProfile } from "@/schemas/profile";
import type { GithubImport, GithubRepo } from "@/features/github/types";

export type GithubField = "name" | "bio" | "location" | "website" | "avatar" | "languages" | "profile";
export type LinkedInScalarField = "fullName" | "title" | "bio" | "location";

export interface GithubSelection {
  data: GithubImport;
  fields: GithubField[];
  repos: GithubRepo[];
}

export interface LinkedInSelection {
  data: Partial<CandidateProfile>;
  fields: LinkedInScalarField[];
  experienceIds: string[];
  educationIds: string[];
  skills: string[];
  certificationIds: string[];
  profileUrl: string;
}

interface GithubApplyResult {
  content: PortfolioContent;
  addedProjects: number;
  updatedProjects: number;
  skipped: number;
}

interface LinkedInApplyResult {
  content: PortfolioContent;
  addedExperience: number;
  addedEducation: number;
  addedSkills: number;
  addedCertifications: number;
  skipped: number;
}

function upsertSocial(socials: PortfolioContent["socials"], label: string, url: string): PortfolioContent["socials"] {
  const index = socials.findIndex((social) => social.label.toLowerCase() === label.toLowerCase());
  if (index >= 0) return socials.map((social, i) => i === index ? { ...social, url } : social);
  return socials.length < 20 ? [...socials, { id: uid(), label, url }] : socials;
}

function showSections(sections: PortfolioContent["sections"], types: SectionType[]): PortfolioContent["sections"] {
  const updated = sections.map((section) => types.includes(section.type) ? { ...section, visible: true } : section);
  const present = new Set(updated.map((section) => section.type));
  for (const type of types) {
    if (type !== "custom" && !present.has(type)) {
      updated.push({ id: type, type, title: SECTION_TITLES[type], visible: true });
    }
  }
  return updated;
}

export function applyGithubSelection(content: PortfolioContent, { data, fields, repos }: GithubSelection): GithubApplyResult {
  const projects = [...content.projects];
  let addedProjects = 0;
  let updatedProjects = 0;
  let skipped = 0;

  for (const repo of repos) {
    const project: ProjectItem = {
      id: uid(),
      name: repo.name,
      description: repo.description,
      url: repo.homepage,
      repo: repo.url,
      tags: [...new Set([repo.language, ...repo.topics].filter(Boolean))],
      featured: true,
    };
    const existingIndex = projects.findIndex((item) => item.repo.toLowerCase() === repo.url.toLowerCase());
    if (existingIndex >= 0) {
      projects[existingIndex] = { ...projects[existingIndex], ...project, id: projects[existingIndex].id };
      updatedProjects++;
    } else if (projects.length < 60) {
      projects.push(project);
      addedProjects++;
    } else {
      skipped++;
    }
  }

  let personal = content.personal;
  let hero = content.hero;
  let skills = content.skills;
  let socials = content.socials;
  if (fields.includes("name") && data.name) {
    personal = { ...personal, fullName: data.name };
    hero = { ...hero, headline: data.name };
  }
  if (fields.includes("bio") && data.bio) hero = { ...hero, subheadline: data.bio };
  if (fields.includes("location") && data.location) personal = { ...personal, location: data.location };
  if (fields.includes("website") && data.blog) personal = { ...personal, website: data.blog };
  if (fields.includes("avatar") && data.avatarUrl) personal = { ...personal, avatar: data.avatarUrl };
  if (fields.includes("languages") && data.languages.length) {
    const existing = new Set(skills.flatMap((group) => group.items.map((skill) => skill.toLowerCase())));
    const languages = data.languages.filter((language) => !existing.has(language.toLowerCase()));
    const index = skills.findIndex((group) => group.name.toLowerCase() === "skills");
    if (index >= 0) {
      const group = skills[index];
      const allowed = languages.slice(0, Math.max(0, 60 - group.items.length));
      skills = skills.map((item, i) => i === index ? { ...item, items: [...item.items, ...allowed] } : item);
      skipped += languages.length - allowed.length;
    } else if (skills.length < 20) {
      const allowed = languages.slice(0, 60);
      skills = [...skills, { id: uid(), name: "Programming languages", items: allowed }];
      skipped += languages.length - allowed.length;
    } else {
      skipped += languages.length;
    }
  }
  if (fields.includes("profile")) {
    const hasGithub = socials.some((social) => social.label.toLowerCase() === "github");
    if (!hasGithub && socials.length >= 20) skipped++;
    else socials = upsertSocial(socials, "GitHub", data.profileUrl);
  }

  return {
    content: {
      ...content,
      personal,
      hero,
      skills,
      socials,
      projects,
      sections: showSections(content.sections, [...(projects.length ? ["projects"] : []), ...(skills.length ? ["skills"] : [])] as SectionType[]),
    },
    addedProjects,
    updatedProjects,
    skipped,
  };
}

export function applyLinkedInSelection(content: PortfolioContent, selection: LinkedInSelection): LinkedInApplyResult {
  const { data, fields, experienceIds, educationIds, skills: selectedSkills, certificationIds, profileUrl } = selection;
  const selectedExperience = (data.experience ?? []).filter((item) => experienceIds.includes(item.id));
  const selectedEducation = (data.education ?? []).filter((item) => educationIds.includes(item.id));
  const selectedCertifications = (data.certifications ?? []).filter((item) => certificationIds.includes(item.id));
  const personal = { ...content.personal };
  let hero = content.hero;
  let about = content.about;
  const experience = [...content.experience];
  const education = [...content.education];
  let skills = content.skills.map((group) => ({ ...group, items: [...group.items] }));
  const certifications = [...content.certifications];
  let socials = content.socials;
  let addedExperience = 0;
  let addedEducation = 0;
  let addedSkills = 0;
  let addedCertifications = 0;
  let skipped = 0;

  if (fields.includes("fullName") && data.fullName) {
    personal.fullName = data.fullName;
    hero = { ...hero, headline: data.fullName };
  }
  if (fields.includes("title") && data.title) personal.title = data.title;
  if (fields.includes("location") && data.location) personal.location = data.location;
  if (fields.includes("bio") && data.bio) {
    about = { body: data.bio };
    if (!hero.subheadline) hero = { ...hero, subheadline: data.bio };
  }
  if (profileUrl) {
    const hasLinkedIn = socials.some((social) => social.label.toLowerCase() === "linkedin");
    if (!hasLinkedIn && socials.length >= 20) skipped++;
    else socials = upsertSocial(socials, "LinkedIn", profileUrl);
  }

  for (const item of selectedExperience) {
    const key = `${item.role}|${item.company}|${item.start}`.toLowerCase();
    if (experience.some((existing) => `${existing.role}|${existing.company}|${existing.start}`.toLowerCase() === key)) { skipped++; continue; }
    if (experience.length >= 40) { skipped++; continue; }
    experience.push({ id: uid(), role: item.role, company: item.company, start: item.start, end: item.end, location: item.location, summary: item.description, bullets: item.bullets });
    addedExperience++;
  }
  for (const item of selectedEducation) {
    const key = `${item.school}|${item.degree}|${item.start}`.toLowerCase();
    if (education.some((existing) => `${existing.school}|${existing.degree}|${existing.start}`.toLowerCase() === key)) { skipped++; continue; }
    if (education.length >= 20) { skipped++; continue; }
    education.push({ id: uid(), school: item.school, degree: item.degree, start: item.start, end: item.end, details: item.details });
    addedEducation++;
  }
  const existingSkills = new Set(skills.flatMap((group) => group.items.map((item) => item.toLowerCase())));
  const newSkills = [...new Set(selectedSkills.filter((skill) => !existingSkills.has(skill.toLowerCase())))];
  if (newSkills.length) {
    const index = skills.findIndex((group) => group.name.toLowerCase() === "skills");
    if (index >= 0) {
      const group = skills[index];
      const allowed = newSkills.slice(0, Math.max(0, 60 - group.items.length));
      skills = skills.map((item, i) => i === index ? { ...item, items: [...item.items, ...allowed] } : item);
      addedSkills += allowed.length;
      skipped += newSkills.length - allowed.length;
    } else if (skills.length < 20) {
      const allowed = newSkills.slice(0, 60);
      skills = [...skills, { id: uid(), name: "Skills", items: allowed }];
      addedSkills += allowed.length;
      skipped += newSkills.length - allowed.length;
    } else {
      skipped += newSkills.length;
    }
  }
  for (const item of selectedCertifications) {
    const key = `${item.name}|${item.issuer}|${item.date}`.toLowerCase();
    if (certifications.some((existing) => `${existing.name}|${existing.issuer}|${existing.date}`.toLowerCase() === key) || !item.name) { skipped++; continue; }
    if (certifications.length >= 40) { skipped++; continue; }
    certifications.push({ id: uid(), name: item.name, issuer: item.issuer, date: item.date, url: item.url });
    addedCertifications++;
  }

  return {
    content: {
      ...content,
      personal,
      hero,
      about,
      experience,
      education,
      skills,
      certifications,
      socials,
      sections: showSections(content.sections, [
        ...(about.body.trim() ? ["about"] : []),
        ...(experience.length ? ["experience"] : []),
        ...(education.length ? ["education"] : []),
        ...(skills.length ? ["skills"] : []),
        ...(certifications.length ? ["certifications"] : []),
      ] as SectionType[]),
    },
    addedExperience,
    addedEducation,
    addedSkills,
    addedCertifications,
    skipped,
  };
}
