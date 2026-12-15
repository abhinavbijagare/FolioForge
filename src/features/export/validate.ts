import { contentSchema, designSchema } from "@/schemas/portfolio";
import type { ProjectFiles } from "./files";

export interface ProjectValidation {
  ok: boolean;
  errors: string[];
  fileCount: number;
  totalBytes: number;
}

const REQUIRED = [
  "package.json",
  "tsconfig.json",
  "vite.config.ts",
  "index.html",
  "README.md",
  ".gitignore",
  "src/main.tsx",
  "src/App.tsx",
  "src/data/portfolio.json",
  "src/portfolio/PortfolioView.tsx",
  "src/portfolio/portfolio.css",
  "src/portfolio/types.ts",
];
const SECRET_PATTERNS = [/sk-[a-zA-Z0-9]{20,}/, /ghp_[a-zA-Z0-9]{20,}/, /service_role/i, /OPENAI_API_KEY/, /postgres(ql)?:\/\//i];
const MAX_TOTAL_BYTES = 8 * 1024 * 1024;

/** Structural validation that runs for every export, before the ZIP is offered. */
export function validateProject(files: ProjectFiles): ProjectValidation {
  const errors: string[] = [];
  const paths = Object.keys(files);
  for (const r of REQUIRED) if (!(r in files)) errors.push(`Missing required file: ${r}`);
  for (const p of paths) if (p.includes("..") || p.startsWith("/")) errors.push(`Unsafe path: ${p}`);

  const parseJson = (p: string): unknown => {
    try {
      return JSON.parse(String(files[p]));
    } catch {
      errors.push(`${p} is not valid JSON`);
      return null;
    }
  };
  const pkg = parseJson("package.json") as { scripts?: Record<string, string> } | null;
  if (pkg && !pkg.scripts?.build) errors.push("package.json has no build script");
  parseJson("tsconfig.json");
  const data = parseJson("src/data/portfolio.json") as { content?: unknown; design?: unknown } | null;
  if (data) {
    const c = contentSchema.safeParse(data.content);
    if (!c.success) errors.push(`portfolio content failed validation: ${c.error.issues[0]?.message}`);
    const d = designSchema.safeParse(data.design);
    if (!d.success) errors.push(`portfolio design failed validation: ${d.error.issues[0]?.message}`);
  }

  let total = 0;
  for (const [p, body] of Object.entries(files)) {
    const size = typeof body === "string" ? Buffer.byteLength(body) : body.length;
    total += size;
    if (typeof body === "string" && !p.endsWith(".json")) {
      for (const re of SECRET_PATTERNS) if (re.test(body)) errors.push(`Possible secret/credential reference in ${p}`);
    }
  }
  if (total > MAX_TOTAL_BYTES) errors.push("Project is larger than the 8 MB export limit");
  return { ok: errors.length === 0, errors, fileCount: paths.length, totalBytes: total };
}
