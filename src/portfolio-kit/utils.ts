import type { PortfolioContent, SectionConfig } from "./types";

/** Only allow safe URL schemes so user content can never inject `javascript:` links. */
export function safeUrl(raw: string | undefined | null): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  if (value.startsWith("#")) return /^#[\w-]*$/.test(value) ? value : "";
  if (/^(https?:|mailto:|tel:)/i.test(value)) {
    try {
      const url = new URL(value);
      return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? value : "";
    } catch {
      return "";
    }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return ""; // any other scheme is rejected
  return `https://${value}`; // bare domain like "example.com"
}

export function safeResumeUrl(raw: string | undefined | null): string {
  const value = (raw ?? "").trim();
  return /^\/(?:p\/[a-z0-9-]+\/resume|api\/resume\/[0-9a-f-]{36}\/download)$/i.test(value) ? value : "";
}

/** Image sources: https URLs, relative asset paths, or small raster data URLs. */
export function safeImage(raw: string | undefined | null): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  if (/^https:\/\//i.test(value)) return value;
  if (/^(\.\/)?images\/[\w.-]+$/.test(value)) return value;
  return "";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export function paragraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function hostLabel(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Does a section have anything worth rendering? Empty sections are skipped in the rendered site. */
export function sectionHasContent(section: SectionConfig, c: PortfolioContent): boolean {
  switch (section.type) {
    case "about":
      return c.about.body.trim().length > 0;
    case "skills":
      return c.skills.some((g) => g.items.length > 0);
    case "experience":
      return c.experience.length > 0;
    case "education":
      return c.education.length > 0;
    case "projects":
      return c.projects.length > 0;
    case "certifications":
      return c.certifications.length > 0;
    case "achievements":
      return c.achievements.length > 0;
    case "services":
      return c.services.length > 0;
    case "testimonials":
      return c.testimonials.length > 0;
    case "contact":
      return Boolean(c.personal.email || c.contact.body || c.socials.length);
    case "custom":
      return (c.custom.find((x) => x.id === section.id)?.body ?? "").trim().length > 0;
  }
}

export function renderableSections(c: PortfolioContent): SectionConfig[] {
  return c.sections.filter((s) => s.visible && sectionHasContent(s, c));
}
