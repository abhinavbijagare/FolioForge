/**
 * Universal portfolio content model.
 * This file is copied verbatim into exported projects, so it must stay dependency-free.
 */
export const TEMPLATE_IDS = [
  "developer-pro",
  "minimal",
  "corporate",
  "executive",
  "editorial",
  "bento",
  "studio",
  "consultant",
  "creative",
  "student",
  "freelancer",
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const SECTION_TYPES = [
  "about",
  "skills",
  "experience",
  "education",
  "projects",
  "certifications",
  "achievements",
  "services",
  "testimonials",
  "contact",
  "custom",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export interface SectionConfig {
  id: string;
  type: SectionType;
  title: string;
  visible: boolean;
}

export interface SkillGroup {
  id: string;
  name: string;
  items: string[];
}
export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  start: string;
  end: string;
  location: string;
  summary: string;
  bullets: string[];
}
export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  start: string;
  end: string;
  details: string;
}
export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  url: string;
  repo: string;
  tags: string[];
  featured: boolean;
}
export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  url: string;
}
export interface AchievementItem {
  id: string;
  text: string;
}
export interface ServiceItem {
  id: string;
  title: string;
  description: string;
}
export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
}
export interface SocialLink {
  id: string;
  label: string;
  url: string;
}
export interface CustomSection {
  id: string;
  body: string;
}

export interface PortfolioContent {
  /** Optional uploaded resume included in the portfolio's public download link. */
  resumeId?: string;
  /** Visitors can download the attached resume only when explicitly enabled. */
  resumeDownloadEnabled?: boolean;
  /** Render-only internal URL, set by the editor and published page. */
  resumeDownloadUrl?: string;
  personal: {
    fullName: string;
    title: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    avatar: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
  };
  about: { body: string };
  skills: SkillGroup[];
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  achievements: AchievementItem[];
  services: ServiceItem[];
  testimonials: TestimonialItem[];
  contact: { body: string; availability: string; ctaLabel: string };
  socials: SocialLink[];
  custom: CustomSection[];
  sections: SectionConfig[];
  meta: {
    generationMode: "ai" | "heuristic" | "manual";
    /** Section ids whose wording was generated and has not been reviewed by the user yet. */
    aiSections: string[];
  };
}

export type CardStyle = "flat" | "outline" | "raised";
export type NavStyle = "bar" | "minimal" | "hidden";
export type HeroLayout = "left" | "center" | "split";
export type ProjectGrid = "1" | "2" | "3" | "list";
export type ImageStyle = "circle" | "rounded" | "square" | "hidden";

export interface PortfolioDesign {
  headingFont: string;
  bodyFont: string;
  headingScale: number;
  bodySize: number;
  headingWeight: number;
  bodyWeight: number;
  lineHeight: number;
  letterSpacing: number;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
    surface: string;
    border: string;
  };
  contentWidth: number;
  sectionSpacing: number;
  radius: number;
  cardStyle: CardStyle;
  navStyle: NavStyle;
  heroLayout: HeroLayout;
  projectGrid: ProjectGrid;
  imageStyle: ImageStyle;
}
