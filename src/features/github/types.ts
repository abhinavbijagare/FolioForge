export interface GithubRepo {
  name: string;
  description: string;
  url: string;
  homepage: string;
  language: string;
  topics: string[];
  stars: number;
  forks: number;
  fork: boolean;
  archived: boolean;
  pushedAt: string;
  score: number;
}

export interface GithubImport {
  username: string;
  name: string;
  bio: string;
  avatarUrl: string;
  profileUrl: string;
  blog: string;
  location: string;
  company: string;
  publicRepos: number;
  followers: number;
  repos: GithubRepo[];
  /** Repository names suggested as portfolio-worthy (user can change the selection). */
  suggested: string[];
  languages: string[];
  fetchedAt: string;
}

export type GithubErrorCode = "invalid_url" | "not_found" | "rate_limited" | "unavailable";

export class GithubError extends Error {
  constructor(
    public code: GithubErrorCode,
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
