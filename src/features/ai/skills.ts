const LANGUAGES = [
  "JavaScript", "TypeScript", "Python", "Java", "Kotlin", "Swift", "C++", "C#", "Rust", "PHP", "Ruby", "Dart", "Scala",
  "Shell", "Bash", "SQL", "HTML", "CSS", "SCSS", "Lua", "Haskell", "Elixir", "MATLAB", "Objective-C", "Solidity", "Jupyter Notebook", "Vue", "Svelte",
];
const FRAMEWORKS = [
  "React", "Next.js", "Vue.js", "Angular", "Svelte", "Node.js", "Express", "NestJS", "Django", "Flask", "FastAPI", "Spring Boot",
  "Laravel", "Rails", "Tailwind CSS", "Bootstrap", "Redux", "GraphQL", "React Native", "Flutter", "TensorFlow", "PyTorch", "Pandas",
  "NumPy", "scikit-learn", "Vite", "Remix", "Astro", ".NET", "jQuery", "Electron",
];
const TOOLS = [
  "Git", "GitHub", "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Firebase", "Supabase", "PostgreSQL", "MySQL", "MongoDB", "Redis",
  "Linux", "Figma", "Jira", "Terraform", "Jenkins", "Vercel", "Netlify", "Postman", "Webpack", "Prisma", "Nginx", "CI/CD", "GitHub Actions",
];

const norm = (s: string) => s.trim().toLowerCase();
const LANG_SET = new Set(LANGUAGES.map(norm));
const FW_SET = new Set(FRAMEWORKS.map(norm));
const TOOL_SET = new Set(TOOLS.map(norm));

/** Technology names used to detect claims about tech the user never provided. */
export const KNOWN_TECH: string[] = [...LANGUAGES, ...FRAMEWORKS, ...TOOLS].filter(
  (t) => !["Shell", "Swift", "Express", "Rails", "Vite", "Vue", "Dart", "Scala", "Lua", "CSS", "HTML", "SQL", "Git"].includes(t) || t.length > 3,
);

export interface SkillCategories {
  languages: string[];
  frameworks: string[];
  tools: string[];
  other: string[];
}

export function categorizeSkills(skills: string[]): SkillCategories {
  const out: SkillCategories = { languages: [], frameworks: [], tools: [], other: [] };
  for (const skill of skills) {
    const k = norm(skill);
    if (LANG_SET.has(k)) out.languages.push(skill);
    else if (FW_SET.has(k)) out.frameworks.push(skill);
    else if (TOOL_SET.has(k)) out.tools.push(skill);
    else out.other.push(skill);
  }
  return out;
}

/** Looks for known technologies inside free text (used by the resume heuristics). */
export function detectKnownTech(text: string): string[] {
  const lower = text.toLowerCase();
  return [...LANGUAGES, ...FRAMEWORKS, ...TOOLS].filter((t) => {
    const re = new RegExp(`(?<![a-z0-9])${t.toLowerCase().replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}(?![a-z0-9])`);
    return re.test(lower);
  });
}
