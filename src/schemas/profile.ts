import { z } from "zod";

const s = (max = 2000) => z.string().max(max);

export const PORTFOLIO_GOALS = ["student", "developer", "freelancer", "professional", "job-seeker", "creative"] as const;
export type PortfolioGoal = (typeof PORTFOLIO_GOALS)[number];

export const sourceTag = z.enum(["github", "resume", "linkedin", "manual"]);
export type SourceTag = z.infer<typeof sourceTag>;

export const candidateProfileSchema = z.object({
  fullName: s(120),
  title: s(160),
  bio: s(4000),
  email: s(200),
  phone: s(60),
  location: s(160),
  website: s(300),
  github: s(300),
  linkedin: s(300),
  avatar: s(400_000),
  skills: z.array(s(60)).max(120),
  experience: z
    .array(
      z.object({
        id: s(40),
        company: s(160),
        role: s(160),
        start: s(40),
        end: s(40),
        location: s(120),
        description: s(1500),
        bullets: z.array(s(500)).max(20),
      }),
    )
    .max(40),
  education: z
    .array(z.object({ id: s(40), school: s(200), degree: s(200), start: s(40), end: s(40), details: s(1500) }))
    .max(20),
  projects: z
    .array(
      z.object({
        id: s(40),
        name: s(120),
        description: s(1500),
        url: s(400),
        repo: s(400),
        tags: z.array(s(60)).max(30),
        stars: z.number().int().min(0).max(10_000_000),
        source: sourceTag,
        selected: z.boolean(),
      }),
    )
    .max(80),
  certifications: z.array(z.object({ id: s(40), name: s(200), issuer: s(160), date: s(40), url: s(400) })).max(40),
  achievements: z.array(s(600)).max(40),
  /** Where each scalar field / list came from, so the UI can show provenance. */
  provenance: z.record(z.string(), sourceTag),
});

export type CandidateProfile = z.infer<typeof candidateProfileSchema>;
export type CandidateProject = CandidateProfile["projects"][number];

export function emptyProfile(): CandidateProfile {
  return {
    fullName: "",
    title: "",
    bio: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    github: "",
    linkedin: "",
    avatar: "",
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    achievements: [],
    provenance: {},
  };
}

export const profileUpdateSchema = z.object({
  fullName: s(120),
  professionalTitle: s(160),
  biography: s(4000),
  location: s(160),
  website: s(300),
  githubUrl: s(300),
  linkedinUrl: s(300),
  avatarUrl: s(400_000),
});
