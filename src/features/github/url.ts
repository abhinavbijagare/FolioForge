const RESERVED = new Set([
  "about", "login", "join", "settings", "orgs", "organizations", "topics", "marketplace", "explore",
  "features", "pricing", "sponsors", "notifications", "pulls", "issues", "search", "enterprise", "apps", "collections", "trending",
]);

const USERNAME = /^[a-z\d]+(?:-[a-z\d]+)*$/i;

/**
 * Extracts a GitHub username from a profile URL, "github.com/user", "@user" or a bare username.
 * Returns null when the input cannot be a valid GitHub username.
 */
export function parseGithubUsername(input: string): string | null {
  let value = (input ?? "").trim();
  if (!value || value.length > 300) return null;
  value = value.replace(/^@/, "");

  let candidate: string | null = null;
  if (/^[\w-]+$/.test(value)) {
    candidate = value;
  } else {
    const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
    try {
      const url = new URL(withProtocol);
      if (!["http:", "https:"].includes(url.protocol)) return null;
      const host = url.hostname.toLowerCase();
      if (host !== "github.com" && host !== "www.github.com") return null;
      candidate = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } catch {
      return null;
    }
  }
  if (!candidate || candidate.length > 39 || !USERNAME.test(candidate)) return null;
  if (RESERVED.has(candidate.toLowerCase())) return null;
  return candidate;
}

/** Extracts a LinkedIn public profile slug; only validates the URL, never fetches it. */
export function parseLinkedInUrl(input: string): string | null {
  const value = (input ?? "").trim();
  if (!value) return null;
  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withProtocol);
    if (!/^([a-z]{2,3}\.)?(www\.)?linkedin\.com$/i.test(url.hostname)) return null;
    const match = /^\/(in|pub)\/([^/]+)/i.exec(url.pathname);
    return match ? `https://www.linkedin.com/in/${match[2]}` : null;
  } catch {
    return null;
  }
}
