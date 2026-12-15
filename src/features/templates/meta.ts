import { uid } from "@/lib/id";
import type { PortfolioContent, SectionConfig, SectionType, TemplateId } from "@/portfolio-kit/types";
import type { PortfolioGoal } from "@/schemas/profile";

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  tagline: string;
  description: string;
  bestFor: string;
  goals: PortfolioGoal[];
  portraitRecommended?: boolean;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "developer-pro",
    name: "Developer Pro",
    tagline: "Dark, technical, project-first",
    description: "A terminal-inspired hero, mono-spaced details, featured projects and a clean experience timeline.",
    bestFor: "Software developers and engineers",
    goals: ["developer"],
  },
  {
    id: "minimal",
    name: "Minimal",
    tagline: "Quiet, typographic, generous whitespace",
    description: "A single narrow column with an editorial serif, subtle navigation and list-style project entries.",
    bestFor: "Job seekers who want their work to speak",
    goals: ["job-seeker"],
  },
  {
    id: "corporate",
    name: "Corporate",
    tagline: "Clear, structured, recruiter-ready",
    description: "A polished profile sidebar with focused experience, education and credential sections.",
    bestFor: "Experienced professionals",
    goals: ["professional"],
    portraitRecommended: true,
  },
  {
    id: "executive",
    name: "Executive",
    tagline: "Confident, refined, leadership-focused",
    description: "A formal profile layout with a deep navy palette, restrained gold accents and clear career history.",
    bestFor: "Leaders and senior professionals",
    goals: ["professional"],
    portraitRecommended: true,
  },
  {
    id: "editorial",
    name: "Editorial",
    tagline: "Considered typography and calm detail",
    description: "A refined, publication-inspired layout with generous whitespace and an elegant project list.",
    bestFor: "Consultants and experienced specialists",
    goals: ["job-seeker"],
  },
  {
    id: "bento",
    name: "Bento",
    tagline: "Modular, sharp, and product-minded",
    description: "A crisp bento-grid introduction that spotlights your profile, strengths and work at a glance.",
    bestFor: "Product builders and technology leaders",
    goals: ["developer", "professional"],
  },
  {
    id: "studio",
    name: "Studio",
    tagline: "Expressive, art-directed, and full of motion",
    description: "Oversized type, a rich dark canvas and a kinetic skills ribbon create a memorable creative portfolio.",
    bestFor: "Designers, artists, and creative technologists",
    goals: ["creative"],
  },
  {
    id: "consultant",
    name: "Consultant",
    tagline: "Credible, service-led, and action-oriented",
    description: "A clear introduction, concise expertise and a confident contact path for independent professionals.",
    bestFor: "Consultants, coaches, and independent advisors",
    goals: ["freelancer", "professional"],
    portraitRecommended: true,
  },
  {
    id: "creative",
    name: "Creative",
    tagline: "Bold type, loud colour, big projects",
    description: "Oversized headlines, a skills marquee and hard-edged project cards with a flexible colour theme.",
    bestFor: "Designers, makers and creative technologists",
    goals: ["creative"],
  },
  {
    id: "student",
    name: "Student",
    tagline: "Education-forward and approachable",
    description: "Leads with education, academic projects, skills, certifications, achievements and internships.",
    bestFor: "Students and recent graduates",
    goals: ["student"],
  },
  {
    id: "freelancer",
    name: "Freelancer",
    tagline: "Services, proof and a clear call to action",
    description: "Services up front, a project showcase, genuine testimonials when you have them, and a contact CTA band.",
    bestFor: "Freelancers and consultants",
    goals: ["freelancer"],
  },
];

export function getTemplateMeta(id: string): TemplateMeta {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export function recommendTemplate(goal: PortfolioGoal): TemplateId {
  const recommended: Record<PortfolioGoal, TemplateId> = {
    student: "student",
    developer: "bento",
    freelancer: "consultant",
    professional: "executive",
    "job-seeker": "editorial",
    creative: "studio",
  };
  return recommended[goal];
}

export const SECTION_TITLES: Record<Exclude<SectionType, "custom">, string> = {
  about: "About",
  skills: "Skills",
  experience: "Experience",
  education: "Education",
  projects: "Projects",
  certifications: "Certifications",
  achievements: "Achievements",
  services: "Services",
  testimonials: "Testimonials",
  contact: "Contact",
};

const ORDERS: Record<TemplateId, Array<Exclude<SectionType, "custom">>> = {
  "developer-pro": ["about", "projects", "skills", "experience", "education", "certifications", "achievements", "services", "testimonials", "contact"],
  minimal: ["about", "experience", "projects", "skills", "education", "certifications", "achievements", "services", "testimonials", "contact"],
  corporate: ["about", "experience", "education", "certifications", "skills", "projects", "achievements", "services", "testimonials", "contact"],
  executive: ["about", "experience", "education", "certifications", "skills", "projects", "achievements", "services", "testimonials", "contact"],
  editorial: ["about", "experience", "projects", "skills", "education", "certifications", "achievements", "services", "testimonials", "contact"],
  bento: ["about", "projects", "skills", "experience", "education", "certifications", "achievements", "services", "testimonials", "contact"],
  studio: ["projects", "about", "skills", "experience", "services", "testimonials", "achievements", "education", "certifications", "contact"],
  consultant: ["about", "services", "experience", "projects", "testimonials", "skills", "education", "certifications", "achievements", "contact"],
  creative: ["projects", "about", "skills", "experience", "services", "achievements", "education", "certifications", "testimonials", "contact"],
  student: ["about", "education", "projects", "skills", "experience", "certifications", "achievements", "services", "testimonials", "contact"],
  freelancer: ["about", "services", "projects", "skills", "experience", "testimonials", "education", "certifications", "achievements", "contact"],
};

export function defaultSections(templateId: TemplateId): SectionConfig[] {
  return ORDERS[templateId].map((type) => ({
    id: type,
    type,
    title: type === "experience" && templateId === "student" ? "Internships & experience" : SECTION_TITLES[type],
    visible: true,
  }));
}

export function newCustomSection(title = "Custom section"): { section: SectionConfig; body: { id: string; body: string } } {
  const id = `custom-${uid()}`;
  return { section: { id, type: "custom", title, visible: true }, body: { id, body: "" } };
}

export function emptyContent(templateId: TemplateId = "developer-pro"): PortfolioContent {
  return {
    personal: { fullName: "", title: "", email: "", phone: "", location: "", website: "", avatar: "" },
    resumeDownloadEnabled: false,
    hero: {
      eyebrow: "",
      headline: "Your name here",
      subheadline: "",
      primaryLabel: "View my work",
      primaryHref: "#pf-projects",
      secondaryLabel: "Get in touch",
      secondaryHref: "#pf-contact",
    },
    about: { body: "" },
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    achievements: [],
    services: [],
    testimonials: [],
    contact: { body: "", availability: "", ctaLabel: "Get in touch" },
    socials: [],
    custom: [],
    sections: defaultSections(templateId),
    meta: { generationMode: "manual", aiSections: [] },
  };
}
