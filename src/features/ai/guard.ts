import { KNOWN_TECH } from "./skills";

const UNVERIFIABLE_WORDS = [
  "award", "awarded", "award-winning", "certified", "founder", "founded", "co-founder", "patent", "patented", "published",
  "million", "billion", "fortune 500", "ranked", "top-rated", "acquired", "keynote",
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const has = (haystack: string, needle: string) =>
  new RegExp(`(?<![a-z0-9])${escape(needle.toLowerCase())}(?![a-z0-9])`).test(haystack);

/**
 * Anti-hallucination check: returns descriptions of claims in `output` that cannot be found in
 * the facts the user supplied (`sourceText`). Covers numbers/metrics, prestige claims and technologies.
 */
export function findUngroundedClaims(output: string, sourceText: string): string[] {
  const source = sourceText.toLowerCase();
  const out = output.toLowerCase();
  const issues: string[] = [];

  const sourceNumbers = new Set(source.match(/\d+(?:[.,]\d+)?/g) ?? []);
  for (const n of new Set(out.match(/\d+(?:[.,]\d+)?/g) ?? [])) {
    if (!sourceNumbers.has(n)) issues.push(`number "${n}" does not appear in the provided information`);
  }
  for (const w of UNVERIFIABLE_WORDS) {
    if (has(out, w) && !has(source, w)) issues.push(`claim "${w}" does not appear in the provided information`);
  }
  for (const tech of KNOWN_TECH) {
    if (has(out, tech) && !has(source, tech)) issues.push(`technology "${tech}" was not provided by the user`);
  }
  return issues;
}
