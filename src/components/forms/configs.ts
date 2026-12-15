import { uid } from "@/lib/id";
import type { FieldDef } from "./entity-editor";

/** Field configs for list sections of the portfolio content model. */
export interface ListConfig {
  fields: FieldDef[];
  blank: () => Record<string, unknown> & { id: string };
  label: (item: Record<string, unknown>) => string;
  add: string;
  empty: string;
}

const s = (v: unknown) => String(v ?? "");

export const CONTENT_LISTS: Record<string, ListConfig> = {
  skills: {
    fields: [
      { key: "name", label: "Group name", type: "text", placeholder: "Languages" },
      { key: "items", label: "Skills", type: "tags", placeholder: "TypeScript, Python" },
    ],
    blank: () => ({ id: uid(), name: "", items: [] }),
    label: (i) => s(i.name) || "Skill group",
    add: "Add skill group",
    empty: "No skills yet. Add a group and list the skills you can genuinely demonstrate.",
  },
  experience: {
    fields: [
      { key: "role", label: "Role", type: "text" },
      { key: "company", label: "Company", type: "text" },
      { key: "start", label: "Start", type: "text", half: true, placeholder: "Jan 2022" },
      { key: "end", label: "End", type: "text", half: true, placeholder: "Present" },
      { key: "location", label: "Location", type: "text" },
      { key: "summary", label: "Summary", type: "textarea", rows: 3 },
      { key: "bullets", label: "Highlights", type: "lines" },
    ],
    blank: () => ({ id: uid(), role: "", company: "", start: "", end: "", location: "", summary: "", bullets: [] }),
    label: (i) => [s(i.role), s(i.company)].filter(Boolean).join(" · "),
    add: "Add experience",
    empty: "No experience added.",
  },
  education: {
    fields: [
      { key: "school", label: "School", type: "text" },
      { key: "degree", label: "Degree / programme", type: "text" },
      { key: "start", label: "Start", type: "text", half: true },
      { key: "end", label: "End", type: "text", half: true },
      { key: "details", label: "Details", type: "textarea", rows: 3 },
    ],
    blank: () => ({ id: uid(), school: "", degree: "", start: "", end: "", details: "" }),
    label: (i) => s(i.school) || s(i.degree),
    add: "Add education",
    empty: "No education added.",
  },
  projects: {
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "description", label: "Description", type: "textarea", rows: 3 },
      { key: "url", label: "Live URL", type: "text", half: true, placeholder: "https://" },
      { key: "repo", label: "Repository URL", type: "text", half: true, placeholder: "https://github.com/…" },
      { key: "tags", label: "Technologies", type: "tags" },
      { key: "featured", label: "Featured project", type: "checkbox" },
    ],
    blank: () => ({ id: uid(), name: "", description: "", url: "", repo: "", tags: [], featured: false }),
    label: (i) => s(i.name),
    add: "Add project",
    empty: "No projects yet.",
  },
  certifications: {
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "issuer", label: "Issuer", type: "text", half: true },
      { key: "date", label: "Date", type: "text", half: true },
      { key: "url", label: "Credential URL", type: "text" },
    ],
    blank: () => ({ id: uid(), name: "", issuer: "", date: "", url: "" }),
    label: (i) => s(i.name),
    add: "Add certification",
    empty: "No certifications added.",
  },
  achievements: {
    fields: [{ key: "text", label: "Achievement", type: "textarea", rows: 2 }],
    blank: () => ({ id: uid(), text: "" }),
    label: (i) => s(i.text).slice(0, 48),
    add: "Add achievement",
    empty: "No achievements added.",
  },
  services: {
    fields: [
      { key: "title", label: "Service", type: "text" },
      { key: "description", label: "Description", type: "textarea", rows: 3 },
    ],
    blank: () => ({ id: uid(), title: "", description: "" }),
    label: (i) => s(i.title),
    add: "Add service",
    empty: "No services added.",
  },
  testimonials: {
    fields: [
      { key: "quote", label: "Quote", type: "textarea", rows: 3, hint: "Only add testimonials from real clients or colleagues." },
      { key: "author", label: "Author", type: "text", half: true },
      { key: "role", label: "Role / company", type: "text", half: true },
    ],
    blank: () => ({ id: uid(), quote: "", author: "", role: "" }),
    label: (i) => s(i.author) || s(i.quote).slice(0, 40),
    add: "Add testimonial",
    empty: "No testimonials. Only genuine testimonials should be added here.",
  },
  socials: {
    fields: [
      { key: "label", label: "Label", type: "text", half: true, placeholder: "GitHub" },
      { key: "url", label: "URL", type: "text", half: true, placeholder: "https://" },
    ],
    blank: () => ({ id: uid(), label: "", url: "" }),
    label: (i) => s(i.label) || s(i.url),
    add: "Add link",
    empty: "No social links.",
  },
};

/** Configs for the onboarding review screen (candidate profile shape). */
export const PROFILE_LISTS: Record<string, ListConfig> = {
  experience: {
    ...CONTENT_LISTS.experience,
    fields: CONTENT_LISTS.experience.fields.map((f) => (f.key === "summary" ? { ...f, key: "description", label: "Description" } : f)),
    blank: () => ({ id: uid(), role: "", company: "", start: "", end: "", location: "", description: "", bullets: [] }),
  },
  education: CONTENT_LISTS.education,
  projects: {
    ...CONTENT_LISTS.projects,
    fields: CONTENT_LISTS.projects.fields.map((f) => (f.key === "featured" ? { key: "selected", label: "Include in portfolio", type: "checkbox" as const } : f)),
    blank: () => ({ id: uid(), name: "", description: "", url: "", repo: "", tags: [], stars: 0, source: "manual", selected: true }),
  },
  certifications: CONTENT_LISTS.certifications,
};
