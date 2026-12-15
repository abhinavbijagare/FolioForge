import { describe, expect, it } from "vitest";
import { applyGithubSelection, applyLinkedInSelection, type GithubSelection, type LinkedInSelection } from "@/features/imports/apply";
import { emptyContent } from "@/features/templates/meta";
import type { GithubImport, GithubRepo } from "@/features/github/types";
import type { CandidateProfile } from "@/schemas/profile";

const githubProfile: GithubImport = {
  username: "test-user",
  name: "Test User",
  bio: "Builds useful tools",
  avatarUrl: "https://avatars.githubusercontent.com/u/1",
  profileUrl: "https://github.com/test-user",
  blog: "https://example.com",
  location: "Remote",
  company: "",
  publicRepos: 1,
  followers: 0,
  repos: [],
  suggested: [],
  languages: ["TypeScript"],
  fetchedAt: "2026-01-01T00:00:00.000Z",
};

const githubRepo: GithubRepo = {
  name: "portfolio-project",
  description: "A project to feature",
  url: "https://github.com/test-user/portfolio-project",
  homepage: "https://example.com/project",
  language: "TypeScript",
  topics: ["portfolio"],
  stars: 4,
  forks: 0,
  fork: false,
  archived: false,
  pushedAt: "2026-01-01T00:00:00Z",
  score: 20,
};

describe("guest profile imports", () => {
  it("applies only selected GitHub fields and projects, and updates a repository instead of duplicating it", () => {
    const selection = { data: githubProfile, fields: ["name", "profile"], repos: [githubRepo] } satisfies GithubSelection;
    const content = emptyContent();
    content.sections = content.sections.filter((section) => section.type === "contact");
    const first = applyGithubSelection(content, selection);
    expect(first.content.personal.fullName).toBe("Test User");
    expect(first.content.hero.subheadline).toBe("");
    expect(first.content.socials).toEqual([expect.objectContaining({ label: "GitHub", url: githubProfile.profileUrl })]);
    expect(first.content.projects).toEqual([expect.objectContaining({ name: "portfolio-project", repo: githubRepo.url, featured: true })]);
    expect(first.content.sections.find((section) => section.type === "projects")?.visible).toBe(true);

    const updated = applyGithubSelection(first.content, {
      ...selection,
      repos: [{ ...githubRepo, description: "Updated project details" }],
    });
    expect(updated.addedProjects).toBe(0);
    expect(updated.updatedProjects).toBe(1);
    expect(updated.content.projects).toHaveLength(1);
    expect(updated.content.projects[0].description).toBe("Updated project details");
  });

  it("applies only selected LinkedIn records and merges duplicate imports safely", () => {
    const linkedInData: Partial<CandidateProfile> = {
      fullName: "LinkedIn User",
      title: "Engineer",
      bio: "Profile summary",
      experience: [
        { id: "selected-role", company: "Acme", role: "Engineer", start: "2024", end: "Present", location: "Remote", description: "Builds software", bullets: [] },
        { id: "excluded-role", company: "Other", role: "Designer", start: "2020", end: "2023", location: "", description: "", bullets: [] },
      ],
      education: [{ id: "excluded-school", school: "Example University", degree: "BSc", start: "2016", end: "2020", details: "" }],
      skills: ["TypeScript", "React"],
      certifications: [{ id: "selected-cert", name: "Cloud Certificate", issuer: "Example", date: "2025", url: "" }],
    };
    const selection = {
      data: linkedInData,
      fields: ["fullName", "bio"],
      experienceIds: ["selected-role"],
      educationIds: [],
      skills: ["TypeScript", "React"],
      certificationIds: ["selected-cert"],
      profileUrl: "https://www.linkedin.com/in/test-user",
    } satisfies LinkedInSelection;
    const content = emptyContent();
    content.sections = content.sections.filter((section) => section.type === "contact");
    const first = applyLinkedInSelection(content, selection);
    expect(first.content.personal.fullName).toBe("LinkedIn User");
    expect(first.content.about.body).toBe("Profile summary");
    expect(first.content.sections.find((section) => section.type === "about")?.visible).toBe(true);
    expect(first.content.experience.map((item) => item.company)).toEqual(["Acme"]);
    expect(first.content.sections.find((section) => section.type === "experience")?.visible).toBe(true);
    expect(first.content.education).toHaveLength(0);
    expect(first.content.skills.flatMap((group) => group.items)).toEqual(["TypeScript", "React"]);
    expect(first.content.certifications.map((item) => item.name)).toEqual(["Cloud Certificate"]);
    expect(first.content.socials).toEqual([expect.objectContaining({ label: "LinkedIn", url: selection.profileUrl })]);

    const repeated = applyLinkedInSelection(first.content, selection);
    expect(repeated.addedExperience).toBe(0);
    expect(repeated.addedCertifications).toBe(0);
    expect(repeated.content.experience).toHaveLength(1);
    expect(repeated.content.certifications).toHaveLength(1);
  });
});
