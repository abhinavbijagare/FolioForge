import { uid } from "@/lib/id";
import type { CandidateProfile } from "@/schemas/profile";

/** Minimal RFC-4180 CSV parser (quoted fields, escaped quotes, embedded newlines). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

/**
 * Converts one file from LinkedIn's official "Get a copy of your data" export into profile fields.
 * Supported: Profile.csv, Positions.csv, Education.csv, Skills.csv, Certifications.csv.
 */
export function parseLinkedInExportCsv(fileName: string, text: string): Partial<CandidateProfile> | null {
  const rows = parseCsv(text);
  const name = fileName.toLowerCase();
  if (name.includes("profile")) {
    const r = rows[0];
    if (!r) return null;
    return { fullName: [r["first name"], r["last name"]].filter(Boolean).join(" "), title: r["headline"] ?? "", bio: r["summary"] ?? "", location: r["geo location"] ?? "" };
  }
  if (name.includes("position")) {
    return {
      experience: rows.map((r) => ({
        id: uid(),
        company: r["company name"] ?? "",
        role: r["title"] ?? "",
        start: r["started on"] ?? "",
        end: r["finished on"] || "Present",
        location: r["location"] ?? "",
        description: r["description"] ?? "",
        bullets: [],
      })),
    };
  }
  if (name.includes("education")) {
    return {
      education: rows.map((r) => ({ id: uid(), school: r["school name"] ?? "", degree: r["degree name"] ?? "", start: r["start date"] ?? "", end: r["end date"] ?? "", details: r["notes"] ?? "" })),
    };
  }
  if (name.includes("skill")) return { skills: rows.map((r) => r["name"] ?? "").filter(Boolean) };
  if (name.includes("certification")) {
    return { certifications: rows.map((r) => ({ id: uid(), name: r["name"] ?? "", issuer: r["authority"] ?? "", date: r["started on"] ?? "", url: r["url"] ?? "" })) };
  }
  return null;
}

/** Combines partial profiles (later files extend earlier ones). */
export function combinePartials(parts: Partial<CandidateProfile>[]): Partial<CandidateProfile> {
  const out: Partial<CandidateProfile> = {};
  for (const p of parts) {
    for (const [k, v] of Object.entries(p) as [keyof CandidateProfile, unknown][]) {
      const prev = out[k];
      if (Array.isArray(v)) (out as Record<string, unknown>)[k] = [...(Array.isArray(prev) ? prev : []), ...v];
      else if (v) (out as Record<string, unknown>)[k] = v;
    }
  }
  return out;
}
