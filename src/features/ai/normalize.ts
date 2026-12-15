import { uid } from "@/lib/id";
import type { GithubImport } from "@/features/github/types";
import { emptyProfile, type CandidateProfile, type SourceTag } from "@/schemas/profile";

export interface SourceBundle {
  github?: GithubImport | null;
  /** Repository names the user chose to include. Defaults to the suggested ones. */
  selectedRepos?: string[];
  resume?: Partial<CandidateProfile> | null;
  linkedin?: Partial<CandidateProfile> | null;
  manual?: Partial<CandidateProfile> | null;
}

type ScalarKey = "fullName" | "title" | "bio" | "email" | "phone" | "location" | "website" | "github" | "linkedin" | "avatar";
const SCALARS: ScalarKey[] = ["fullName", "title", "bio", "email", "phone", "location", "website", "github", "linkedin", "avatar"];

const clean = (s: string | undefined | null) => (s ?? "").trim();
const key = (...parts: string[]) => parts.map((p) => p.toLowerCase().replace(/\s+/g, " ").trim()).join("|");

function dedupe<T>(items: T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = keyOf(item);
    if (!k.replace(/\|/g, "") || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Merges every import source into one reviewable profile. Precedence for single values is
 * manual > resume > linkedin > github, so the user's own words always win. Nothing is invented here.
 */
export function mergeSources(bundle: SourceBundle): CandidateProfile {
  const result = emptyProfile();
  const gh = bundle.github;
  const ghScalars: Partial<Record<ScalarKey, string>> = gh
    ? {
        fullName: gh.name,
        bio: gh.bio,
        location: gh.location,
        website: gh.blog,
        github: gh.profileUrl,
        avatar: gh.avatarUrl,
      }
    : {};

  const layers: Array<[SourceTag, Partial<CandidateProfile> | Partial<Record<ScalarKey, string>> | null | undefined]> = [
    ["manual", bundle.manual],
    ["resume", bundle.resume],
    ["linkedin", bundle.linkedin],
    ["github", ghScalars],
  ];

  for (const k of SCALARS) {
    for (const [source, layer] of layers) {
      const value = clean((layer as Partial<Record<ScalarKey, string>> | null | undefined)?.[k]);
      if (value) {
        result[k] = value;
        result.provenance[k] = source;
        break;
      }
    }
  }

  const listLayers: Array<[SourceTag, Partial<CandidateProfile> | null | undefined]> = [
    ["manual", bundle.manual],
    ["resume", bundle.resume],
    ["linkedin", bundle.linkedin],
  ];

  const track = (field: string, source: SourceTag, count: number) => {
    if (count > 0 && !result.provenance[field]) result.provenance[field] = source;
  };

  // Skills: user-provided first, then languages GitHub shows the user actually uses.
  const skills: string[] = [];
  for (const [source, layer] of listLayers) {
    skills.push(...(layer?.skills ?? []).map(clean));
    track("skills", source, layer?.skills?.length ?? 0);
  }
  if (gh) {
    skills.push(...gh.languages);
    track("skills", "github", gh.languages.length);
  }
  result.skills = dedupe(skills.filter(Boolean), (s) => s.toLowerCase());

  const experience = listLayers.flatMap(([source, l]) => {
    track("experience", source, l?.experience?.length ?? 0);
    return l?.experience ?? [];
  });
  result.experience = dedupe(experience, (e) => key(e.company, e.role)).map((e) => ({ ...e, id: e.id || uid() }));

  const education = listLayers.flatMap(([source, l]) => {
    track("education", source, l?.education?.length ?? 0);
    return l?.education ?? [];
  });
  result.education = dedupe(education, (e) => key(e.school, e.degree)).map((e) => ({ ...e, id: e.id || uid() }));

  const certs = listLayers.flatMap(([source, l]) => {
    track("certifications", source, l?.certifications?.length ?? 0);
    return l?.certifications ?? [];
  });
  result.certifications = dedupe(certs, (c) => key(c.name)).map((c) => ({ ...c, id: c.id || uid() }));

  const achievements = listLayers.flatMap(([source, l]) => {
    track("achievements", source, l?.achievements?.length ?? 0);
    return (l?.achievements ?? []).map(clean);
  });
  result.achievements = dedupe(achievements, (a) => a.toLowerCase());

  const projects: CandidateProfile["projects"] = [];
  for (const [source, layer] of listLayers) {
    track("projects", source, layer?.projects?.length ?? 0);
    for (const p of layer?.projects ?? []) projects.push({ ...p, id: p.id || uid(), source: p.source ?? source });
  }
  if (gh) {
    const selected = new Set((bundle.selectedRepos ?? gh.suggested).map((n) => n.toLowerCase()));
    track("projects", "github", selected.size);
    for (const r of gh.repos) {
      projects.push({
        id: uid(),
        name: r.name,
        description: r.description,
        url: r.homepage,
        repo: r.url,
        tags: [...new Set([r.language, ...r.topics].filter(Boolean))].slice(0, 8),
        stars: r.stars,
        source: "github",
        selected: selected.has(r.name.toLowerCase()),
      });
    }
  }
  result.projects = dedupe(projects, (p) => key(p.name));
  return result;
}
