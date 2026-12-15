import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { aiCopySchema, heuristicCopy } from "@/features/ai/copy";
import { findUngroundedClaims } from "@/features/ai/guard";
import { mergeSources } from "@/features/ai/normalize";
import { categorizeSkills } from "@/features/ai/skills";
import { defaultReadmeOptions, generateReadme } from "@/features/readme/generate";
import { buildPortfolioContent } from "@/features/templates/build";
import { recommendTemplate } from "@/features/templates/meta";
import { resumeDownloadResponse } from "@/features/resume/download";
import { sampleContent } from "@/features/templates/sample";
import { PortfolioView } from "@/portfolio-kit/PortfolioView";
import { TEMPLATE_DESIGNS, contrastRatio } from "@/portfolio-kit/theme";
import { TEMPLATE_IDS } from "@/portfolio-kit/types";
import { safeImage, safeResumeUrl, safeUrl } from "@/portfolio-kit/utils";
import { contentSchema, designSchema } from "@/schemas/portfolio";
import { emptyProfile } from "@/schemas/profile";
import type { GithubImport } from "@/features/github/types";

const gh: GithubImport = {
  username: "jane", name: "Jane Doe", bio: "Builds things", avatarUrl: "https://example.com/a.png", profileUrl: "https://github.com/jane", blog: "", location: "Berlin", company: "", publicRepos: 2, followers: 1,
  repos: [
    { name: "alpha", description: "Alpha tool", url: "https://github.com/jane/alpha", homepage: "", language: "Rust", topics: ["cli"], stars: 5, forks: 0, fork: false, archived: false, pushedAt: "2024-01-01", score: 10 },
    { name: "beta", description: "", url: "https://github.com/jane/beta", homepage: "", language: "Go", topics: [], stars: 0, forks: 0, fork: true, archived: false, pushedAt: "2020-01-01", score: 1 },
  ],
  suggested: ["alpha"], languages: ["Rust", "Go"], fetchedAt: "",
};

describe("mergeSources", () => {
  it("prefers manual > resume > linkedin > github and tracks provenance", () => {
    const p = mergeSources({ github: gh, manual: { fullName: "Jane Manual" }, resume: { fullName: "Jane Resume", title: "Engineer", skills: ["TypeScript"] }, linkedin: { title: "Headline", skills: ["typescript", "SQL"] } });
    expect(p.fullName).toBe("Jane Manual");
    expect(p.provenance.fullName).toBe("manual");
    expect(p.title).toBe("Engineer");
    expect(p.provenance.title).toBe("resume");
    expect(p.location).toBe("Berlin");
    expect(p.provenance.location).toBe("github");
    expect(p.skills).toEqual(["TypeScript", "SQL", "Rust", "Go"]);
  });
  it("only selects chosen repositories and does not fabricate anything", () => {
    const p = mergeSources({ github: gh });
    expect(p.projects.find((x) => x.name === "alpha")?.selected).toBe(true);
    expect(p.projects.find((x) => x.name === "beta")?.selected).toBe(false);
    expect(p.experience).toEqual([]);
    expect(p.education).toEqual([]);
    expect(p.certifications).toEqual([]);
  });
});

describe("anti-hallucination guard", () => {
  const facts = JSON.stringify({ skills: ["TypeScript", "React"], experience: [{ company: "Acme", role: "Developer", start: "2020" }] });
  it("accepts text grounded in the facts", () => {
    expect(findUngroundedClaims("Developer at Acme working with TypeScript and React since 2020.", facts)).toEqual([]);
  });
  it("flags invented metrics, awards and technologies", () => {
    const issues = findUngroundedClaims("Increased revenue by 40% with Kubernetes and won an award.", facts).join(" | ");
    expect(issues).toContain('"40"');
    expect(issues).toContain("award");
    expect(issues).toContain("Kubernetes");
  });
});

describe("AI output validation and copy", () => {
  it("rejects malformed AI output", () => {
    expect(aiCopySchema.safeParse({ headline: "x" }).success).toBe(false);
    expect(aiCopySchema.safeParse({ headline: "a", subheadline: "b", about: "c", contactBody: "d", projectDescriptions: [], recommendedTemplate: "nope", notes: [] }).success).toBe(false);
  });
  it("heuristic copy only uses provided facts and validates", () => {
    const profile = { ...emptyProfile(), fullName: "Jane Doe", title: "Engineer", skills: ["Rust"] };
    const copy = heuristicCopy(profile, "developer");
    expect(aiCopySchema.safeParse(copy).success).toBe(true);
    expect(findUngroundedClaims(`${copy.headline} ${copy.subheadline} ${copy.about}`, JSON.stringify(profile))).toEqual([]);
  });
  it("builds content that satisfies the universal schema", () => {
    const profile = mergeSources({ github: gh, manual: { fullName: "Jane", email: "j@example.com" } });
    const content = buildPortfolioContent(profile, heuristicCopy(profile, "developer"), "minimal", "heuristic");
    expect(contentSchema.safeParse(content).success).toBe(true);
    expect(content.resumeDownloadEnabled).toBe(false);
    expect(content.projects.map((p) => p.name)).toEqual(["alpha"]);
    expect(contentSchema.safeParse({ ...content, resumeId: "123e4567-e89b-12d3-a456-426614174000", resumeDownloadEnabled: false }).success).toBe(true);
    expect(contentSchema.parse({ ...content, resumeDownloadUrl: "/api/resume/123e4567-e89b-12d3-a456-426614174000/download" }).resumeDownloadUrl).toBeUndefined();
  });
  it("categorises skills", () => {
    expect(categorizeSkills(["TypeScript", "React", "Docker", "Public speaking"])).toEqual({ languages: ["TypeScript"], frameworks: ["React"], tools: ["Docker"], other: ["Public speaking"] });
  });
});

describe("README generator", () => {
  const content = sampleContent("developer-pro");
  it("generates sections from verified content only", () => {
    const md = generateReadme(content, defaultReadmeOptions());
    expect(md).toContain("# Hi, I'm Jordan Avery");
    expect(md).toContain("## Featured projects");
    expect(md).toContain("task-runner");
    expect(md).not.toMatch(/shields\.io|github-readme-stats/);
  });
  it("respects options: badges, stats toggle and section removal", () => {
    const o = defaultReadmeOptions("jordan");
    o.skillBadges = true;
    o.sections.stats = true;
    o.sections.contact = false;
    const md = generateReadme(content, o);
    expect(md).toContain("img.shields.io");
    expect(md).toContain("github-readme-stats.vercel.app/api?username=jordan");
    expect(md).not.toContain("## Contact");
  });
  it("regenerates a single section without touching manual edits elsewhere", () => {
    const o = defaultReadmeOptions();
    const edited = generateReadme(content, o).replace("Jordan Avery", "Edited Name");
    const regenerated = generateReadme(content, o, ["skills"], edited);
    expect(regenerated).toContain("Edited Name");
  });
});

describe("portfolio templates", () => {
  it("recommends templates tailored to each portfolio goal", () => {
    expect(recommendTemplate("developer")).toBe("bento");
    expect(recommendTemplate("professional")).toBe("executive");
    expect(recommendTemplate("creative")).toBe("studio");
    expect(recommendTemplate("freelancer")).toBe("consultant");
    expect(recommendTemplate("job-seeker")).toBe("editorial");
  });

  it.each(TEMPLATE_IDS)("renders %s with sample content and a valid design", (id) => {
    const content = sampleContent(id);
    expect(designSchema.safeParse(TEMPLATE_DESIGNS[id]).success).toBe(true);
    expect(contentSchema.safeParse(content).success).toBe(true);
    const html = renderToStaticMarkup(<PortfolioView content={content} design={TEMPLATE_DESIGNS[id]} templateId={id} />);
    expect(html).toContain(`data-template="${id}"`);
    expect(html).toContain("Jordan Avery");
    expect(html).toContain("task-runner");
  });
  it("escapes user content and blocks unsafe URLs", () => {
    const content = sampleContent("minimal");
    content.about.body = '<script>alert("x")</script>';
    content.projects[0].url = "javascript:alert(1)";
    content.projects[0].repo = "https://example.com/ok";
    content.personal.avatar = "javascript:alert(2)";
    const html = renderToStaticMarkup(<PortfolioView content={content} design={TEMPLATE_DESIGNS.minimal} templateId="minimal" />);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("https://example.com/ok");
  });
  it("hides hidden and empty sections", () => {
    const content = sampleContent("freelancer");
    content.sections = content.sections.map((s) => (s.type === "services" ? { ...s, visible: false } : s));
    content.testimonials = [];
    const html = renderToStaticMarkup(<PortfolioView content={content} design={TEMPLATE_DESIGNS.freelancer} templateId="freelancer" />);
    expect(html).not.toContain("pf-section--services");
    expect(html).not.toContain("pf-section--testimonials");
  });
  it("shows a resume download CTA only for a safe internal download path", () => {
    const content = sampleContent("executive");
    content.resumeDownloadUrl = "/p/jane-doe/resume";
    let html = renderToStaticMarkup(<PortfolioView content={content} design={TEMPLATE_DESIGNS.executive} templateId="executive" />);
    expect(html).not.toContain("Download resume");
    content.resumeDownloadEnabled = true;
    html = renderToStaticMarkup(<PortfolioView content={content} design={TEMPLATE_DESIGNS.executive} templateId="executive" />);
    expect(html).toContain('href="/p/jane-doe/resume" download="">Download resume</a>');
    expect(safeResumeUrl("//attacker.example/file")).toBe("");
  });
});

describe("resume download response", () => {
  it("serves the uploaded bytes as a safe attachment", async () => {
    const response = resumeDownloadResponse("my-resume.pdf", Buffer.from("%PDF-test"));
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="my-resume.pdf"');
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toBe("%PDF-test");
  });
});

describe("kit utilities", () => {
  it("safeUrl / safeImage", () => {
    expect(safeUrl("javascript:alert(1)")).toBe("");
    expect(safeUrl("data:text/html,x")).toBe("");
    expect(safeUrl("example.com")).toBe("https://example.com");
    expect(safeUrl("mailto:a@b.co")).toBe("mailto:a@b.co");
    expect(safeUrl("#pf-projects")).toBe("#pf-projects");
    expect(safeImage("images/avatar.jpg")).toBe("images/avatar.jpg");
    expect(safeImage("data:image/svg+xml;base64,AAA=")).toBe("");
    expect(safeResumeUrl("/api/resume/123e4567-e89b-12d3-a456-426614174000/download")).toBe("/api/resume/123e4567-e89b-12d3-a456-426614174000/download");
    expect(safeResumeUrl("https://attacker.example/resume")).toBe("");
  });
  it("contrast ratio", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#7a7a7a")).toBeLessThan(1.2);
  });
});
