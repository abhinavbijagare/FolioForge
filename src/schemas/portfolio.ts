import { z } from "zod";
import {
  SECTION_TYPES,
  TEMPLATE_IDS,
  type PortfolioContent,
  type PortfolioDesign,
} from "@/portfolio-kit/types";

const text = (max = 2000) => z.string().max(max);
const id = z.string().min(1).max(40);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Colours must be 6-digit hex values");
const tags = z.array(text(60)).max(60);
// Avatar: data URL (resized client side) or URL. Capped to keep rows small.
const avatar = z.string().max(400_000);

export const templateIdSchema = z.enum(TEMPLATE_IDS);

export const contentSchema: z.ZodType<PortfolioContent> = z.object({
  resumeId: z.string().uuid().optional(),
  resumeDownloadEnabled: z.boolean().optional(),
  personal: z.object({
    fullName: text(120),
    title: text(160),
    email: text(200),
    phone: text(60),
    location: text(160),
    website: text(300),
    avatar,
  }),
  hero: z.object({
    eyebrow: text(120),
    headline: text(200),
    subheadline: text(600),
    primaryLabel: text(60),
    primaryHref: text(300),
    secondaryLabel: text(60),
    secondaryHref: text(300),
  }),
  about: z.object({ body: text(6000) }),
  skills: z.array(z.object({ id, name: text(80), items: tags })).max(20),
  experience: z
    .array(
      z.object({
        id,
        company: text(160),
        role: text(160),
        start: text(40),
        end: text(40),
        location: text(120),
        summary: text(1500),
        bullets: z.array(text(500)).max(20),
      }),
    )
    .max(40),
  education: z
    .array(z.object({ id, school: text(200), degree: text(200), start: text(40), end: text(40), details: text(1500) }))
    .max(20),
  projects: z
    .array(
      z.object({
        id,
        name: text(120),
        description: text(1500),
        url: text(400),
        repo: text(400),
        tags,
        featured: z.boolean(),
      }),
    )
    .max(60),
  certifications: z.array(z.object({ id, name: text(200), issuer: text(160), date: text(40), url: text(400) })).max(40),
  achievements: z.array(z.object({ id, text: text(600) })).max(40),
  services: z.array(z.object({ id, title: text(120), description: text(800) })).max(20),
  testimonials: z.array(z.object({ id, quote: text(1200), author: text(120), role: text(160) })).max(20),
  contact: z.object({ body: text(1000), availability: text(160), ctaLabel: text(60) }),
  socials: z.array(z.object({ id, label: text(60), url: text(400) })).max(20),
  custom: z.array(z.object({ id, body: text(6000) })).max(20),
  sections: z
    .array(z.object({ id, type: z.enum(SECTION_TYPES), title: text(80), visible: z.boolean() }))
    .max(40),
  meta: z.object({
    generationMode: z.enum(["ai", "heuristic", "manual"]),
    aiSections: z.array(text(40)).max(40),
  }),
});

const num = (min: number, max: number) => z.number().min(min).max(max);

export const designSchema: z.ZodType<PortfolioDesign> = z.object({
  headingFont: text(40),
  bodyFont: text(40),
  headingScale: num(0.7, 1.6),
  bodySize: num(13, 22),
  headingWeight: num(300, 900),
  bodyWeight: num(300, 700),
  lineHeight: num(1.1, 2.2),
  letterSpacing: num(-0.08, 0.2),
  colors: z.object({
    primary: hex,
    secondary: hex,
    accent: hex,
    background: hex,
    text: hex,
    surface: hex,
    border: hex,
  }),
  contentWidth: num(560, 1440),
  sectionSpacing: num(24, 200),
  radius: num(0, 40),
  cardStyle: z.enum(["flat", "outline", "raised"]),
  navStyle: z.enum(["bar", "minimal", "hidden"]),
  heroLayout: z.enum(["left", "center", "split"]),
  projectGrid: z.enum(["1", "2", "3", "list"]),
  imageStyle: z.enum(["circle", "rounded", "square", "hidden"]),
});

export const portfolioPatchSchema = z
  .object({
    title: z.string().trim().min(1).max(100).optional(),
    templateId: templateIdSchema.optional(),
    content: contentSchema.optional(),
    design: designSchema.optional(),
    status: z.enum(["draft", "published"]).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");
