import { describe, expect, it, vi } from "vitest";
import { parseGithubUsername, parseLinkedInUrl } from "@/features/github/url";
import { fetchGithubImport, scoreRepo } from "@/features/github/client";
import { parseResumeText } from "@/features/resume/heuristic";
import { MAX_RESUME_BYTES, validateResumeFile } from "@/features/resume/validate";
import { parseCsv, parseLinkedInExportCsv } from "@/features/linkedin/export";

describe("parseGithubUsername", () => {
  it.each([
    ["https://github.com/octocat", "octocat"],
    ["http://www.github.com/octocat/", "octocat"],
    ["github.com/octocat/hello-world", "octocat"],
    ["@octocat", "octocat"],
    ["octocat", "octocat"],
    ["https://github.com/octo-cat?tab=repositories", "octo-cat"],
  ])("parses %s", (input, expected) => expect(parseGithubUsername(input)).toBe(expected));

  it.each(["", "https://gitlab.com/octocat", "https://github.com/", "https://github.com/settings", "javascript:alert(1)", "https://github.com/-bad", "https://github.com/a--b", "not a url", "https://evil.com/github.com/octocat"])(
    "rejects %s",
    (input) => expect(parseGithubUsername(input)).toBeNull(),
  );
});

describe("parseLinkedInUrl", () => {
  it("accepts profile URLs and rejects others", () => {
    expect(parseLinkedInUrl("https://www.linkedin.com/in/jane-doe/")).toBe("https://www.linkedin.com/in/jane-doe");
    expect(parseLinkedInUrl("linkedin.com/in/jane")).toBe("https://www.linkedin.com/in/jane");
    expect(parseLinkedInUrl("https://example.com/in/jane")).toBeNull();
    expect(parseLinkedInUrl("https://linkedin.com/company/acme")).toBeNull();
  });
});

describe("scoreRepo", () => {
  const base = { name: "x", description: "d", url: "", homepage: "", language: "TS", topics: [], stars: 0, forks: 0, fork: false, archived: false, pushedAt: "2000-01-01" };
  it("prefers starred, described, original repositories", () => {
    expect(scoreRepo({ ...base, stars: 10 })).toBeGreaterThan(scoreRepo(base));
    expect(scoreRepo(base)).toBeGreaterThan(scoreRepo({ ...base, fork: true }));
  });
});

describe("fetchGithubImport", () => {
  it("recommends all notable repositories while excluding forks and archived projects", async () => {
    const username = `folioforge-test-${Date.now()}`;
    const user = {
      login: username,
      name: "Test Developer",
      bio: "Builds software",
      avatar_url: "https://avatars.githubusercontent.com/u/1",
      html_url: `https://github.com/${username}`,
      blog: "",
      location: "",
      company: null,
      public_repos: 11,
      followers: 0,
    };
    const makeRepo = (name: string, changes: Record<string, unknown> = {}) => ({
      name,
      description: `Description for ${name}`,
      html_url: `https://github.com/${username}/${name}`,
      homepage: null,
      language: "TypeScript",
      topics: [],
      stargazers_count: 0,
      forks_count: 0,
      fork: false,
      archived: false,
      pushed_at: "2020-01-01T00:00:00Z",
      ...changes,
    });
    const repositories = [
      ...Array.from({ length: 8 }, (_, index) => makeRepo(`major-${index + 1}`)),
      makeRepo("forked", { fork: true }),
      makeRepo("archived", { archived: true }),
      makeRepo("empty", { description: null }),
    ];
    const request = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(user), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(repositories), { status: 200 }));
    vi.stubGlobal("fetch", request);
    try {
      const imported = await fetchGithubImport(username);
      expect(imported.suggested).toHaveLength(8);
      expect(imported.suggested).toEqual(expect.arrayContaining(Array.from({ length: 8 }, (_, index) => `major-${index + 1}`)));
      expect(imported.suggested).not.toContain("forked");
      expect(imported.suggested).not.toContain("archived");
      expect(imported.suggested).not.toContain("empty");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("validateResumeFile", () => {
  const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 1, 2, 3]);
  const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0]);
  it("accepts valid PDF and DOCX signatures", () => {
    expect(validateResumeFile({ name: "cv.pdf", size: 1000, type: "application/pdf" }, pdf)).toEqual({ ok: true, kind: "pdf" });
    expect(validateResumeFile({ name: "cv.docx", size: 1000, type: "" }, zip)).toEqual({ ok: true, kind: "docx" });
  });
  it("rejects wrong extension, spoofed content, empty and oversized files", () => {
    expect(validateResumeFile({ name: "cv.exe", size: 10, type: "" }, pdf).ok).toBe(false);
    expect(validateResumeFile({ name: "cv.pdf", size: 10, type: "application/pdf" }, zip).ok).toBe(false);
    expect(validateResumeFile({ name: "cv.pdf", size: 0, type: "application/pdf" }, pdf).ok).toBe(false);
    expect(validateResumeFile({ name: "cv.pdf", size: MAX_RESUME_BYTES + 1, type: "application/pdf" }, pdf).ok).toBe(false);
    expect(validateResumeFile({ name: "cv.pdf", size: 10, type: "text/html" }, pdf).ok).toBe(false);
  });
});

const RESUME = `Jane Doe
Software Engineer
jane@example.com | +1 555 123 4567 | github.com/janedoe | linkedin.com/in/janedoe

SUMMARY
Engineer who builds web applications.

EXPERIENCE
Senior Developer, Acme Corp  Jan 2021 - Present
• Built the billing dashboard with React
• Mentored two junior developers
Developer | Beta LLC 2018 - 2020
• Maintained internal APIs

EDUCATION
State University
B.Sc. Computer Science 2014 - 2018

SKILLS
Languages: TypeScript, Python, SQL
Tools: Docker, Git

PROJECTS
Task Runner
• CLI tool written in TypeScript

CERTIFICATIONS
AWS Cloud Practitioner 2022
`;

describe("parseResumeText", () => {
  const p = parseResumeText(RESUME);
  it("extracts contact details", () => {
    expect(p.fullName).toBe("Jane Doe");
    expect(p.title).toBe("Software Engineer");
    expect(p.email).toBe("jane@example.com");
    expect(p.github).toContain("github.com/janedoe");
    expect(p.linkedin).toContain("linkedin.com/in/janedoe");
  });
  it("extracts sections", () => {
    expect(p.bio).toContain("builds web applications");
    expect(p.skills).toEqual(expect.arrayContaining(["TypeScript", "Python", "Docker"]));
    expect(p.experience).toHaveLength(2);
    expect(p.experience?.[0]).toMatchObject({ role: "Senior Developer", company: "Acme Corp", start: "Jan 2021", end: "Present" });
    expect(p.experience?.[0].bullets).toHaveLength(2);
    expect(p.education?.[0].school).toContain("State University");
    expect(p.projects?.[0].name).toBe("Task Runner");
    expect(p.certifications?.[0].name).toContain("AWS Cloud Practitioner");
  });
  it("never invents data from empty input", () => {
    const e = parseResumeText("");
    expect(e.experience).toEqual([]);
    expect(e.skills).toEqual([]);
    expect(e.email).toBe("");
  });
});

describe("LinkedIn export CSV", () => {
  it("parses quoted fields", () => {
    expect(parseCsv('Name,Note\n"Smith, J","said ""hi"""\n')).toEqual([{ name: "Smith, J", note: 'said "hi"' }]);
  });
  it("maps Positions.csv", () => {
    const csv = 'Company Name,Title,Description,Location,Started On,Finished On\nAcme,Engineer,"Did things",Remote,Jan 2020,\n';
    const r = parseLinkedInExportCsv("Positions.csv", csv);
    expect(r?.experience?.[0]).toMatchObject({ company: "Acme", role: "Engineer", start: "Jan 2020", end: "Present" });
    expect(parseLinkedInExportCsv("unknown.csv", "a,b\n1,2")).toBeNull();
  });
});
