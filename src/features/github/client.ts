import { GithubError, type GithubImport, type GithubRepo } from "./types";

const API = "https://api.github.com";
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; data: GithubImport }>();

interface ApiUser {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  blog: string | null;
  location: string | null;
  company: string | null;
  public_repos: number;
  followers: number;
}
interface ApiRepo {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  archived: boolean;
  pushed_at: string;
}

export function scoreRepo(r: Omit<GithubRepo, "score">, now = Date.now()): number {
  const recent = r.pushedAt && now - new Date(r.pushedAt).getTime() < 365 * 24 * 3600 * 1000 ? 3 : 0;
  return (
    r.stars * 3 +
    r.forks * 2 +
    (r.description ? 4 : 0) +
    (r.homepage ? 2 : 0) +
    Math.min(r.topics.length, 4) +
    recent -
    (r.fork ? 10 : 0) -
    (r.archived ? 3 : 0)
  );
}

async function ghFetch<T>(path: string, token?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new GithubError("unavailable", "Could not reach GitHub. Check your connection and try again.", 502);
  }
  if (res.status === 404) throw new GithubError("not_found", "That GitHub profile doesn't exist or isn't public.", 404);
  if (res.status === 403 || res.status === 429) {
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    const minutes = reset ? Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 60000)) : null;
    throw new GithubError(
      "rate_limited",
      `GitHub's API rate limit was reached${minutes ? `. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}` : ""}.`,
      429,
    );
  }
  if (!res.ok) throw new GithubError("unavailable", `GitHub returned an unexpected error (${res.status}).`, 502);
  return (await res.json()) as T;
}

/** Imports public profile + repository metadata through the official GitHub REST API. */
export async function fetchGithubImport(username: string, token?: string): Promise<GithubImport> {
  const key = username.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;

  const [user, repos] = await Promise.all([
    ghFetch<ApiUser>(`/users/${encodeURIComponent(username)}`, token),
    ghFetch<ApiRepo[]>(`/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed&type=owner`, token),
  ]);

  const mapped: GithubRepo[] = repos
    .filter((r) => r.name.toLowerCase() !== user.login.toLowerCase()) // skip the profile README repo
    .map((r) => {
      const base = {
        name: r.name,
        description: r.description ?? "",
        url: r.html_url,
        homepage: r.homepage ?? "",
        language: r.language ?? "",
        topics: r.topics ?? [],
        stars: r.stargazers_count,
        forks: r.forks_count,
        fork: r.fork,
        archived: r.archived,
        pushedAt: r.pushed_at,
      };
      return { ...base, score: scoreRepo(base) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);

  const languageCount = new Map<string, number>();
  for (const r of mapped) if (r.language && !r.fork) languageCount.set(r.language, (languageCount.get(r.language) ?? 0) + 1);

  const data: GithubImport = {
    username: user.login,
    name: user.name ?? "",
    bio: user.bio ?? "",
    avatarUrl: user.avatar_url,
    profileUrl: user.html_url,
    blog: user.blog ?? "",
    location: user.location ?? "",
    company: user.company ?? "",
    publicRepos: user.public_repos,
    followers: user.followers,
    repos: mapped,
    suggested: mapped.filter((r) => !r.fork && !r.archived && (r.description || r.stars > 0)).map((r) => r.name),
    languages: [...languageCount.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l),
    fetchedAt: new Date().toISOString(),
  };
  cache.set(key, { at: Date.now(), data });
  return data;
}
