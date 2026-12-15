import { readFile } from "node:fs/promises";
import path from "node:path";
import { googleFontsHref } from "@/portfolio-kit/theme";
import type { PortfolioContent, PortfolioDesign, TemplateId } from "@/portfolio-kit/types";
import { slugify } from "@/lib/id";

export type ProjectFiles = Record<string, string | Buffer>;

const KIT_FILES = ["types.ts", "theme.ts", "utils.ts", "sections.tsx", "layouts.tsx", "PortfolioView.tsx", "portfolio.css"];

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function readKit(): Promise<ProjectFiles> {
  const dir = path.join(process.cwd(), "src", "portfolio-kit");
  const out: ProjectFiles = {};
  for (const f of KIT_FILES) out[`src/portfolio/${f}`] = await readFile(path.join(dir, f), "utf8");
  return out;
}

function extractAvatar(content: PortfolioContent): { content: PortfolioContent; asset?: { path: string; data: Buffer } } {
  const m = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([a-z0-9+/=]+)$/i.exec(content.personal.avatar);
  if (!m) return { content: { ...content, personal: { ...content.personal, avatar: /^https:\/\//.test(content.personal.avatar) ? content.personal.avatar : "" } } };
  const ext = m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase();
  return {
    content: { ...content, personal: { ...content.personal, avatar: `images/avatar.${ext}` } },
    asset: { path: `public/images/avatar.${ext}`, data: Buffer.from(m[2], "base64") },
  };
}

function readme(title: string, name: string): string {
  return `# ${title}

Portfolio website for ${name || "you"}, generated with FolioForge. It is a standalone [Vite](https://vite.dev) + React + TypeScript project — it does not depend on FolioForge to run.

## Getting started

\`\`\`bash
npm install
npm run dev        # start a local dev server
npm run build      # production build into dist/
npm run preview    # preview the production build
\`\`\`

Requires Node.js 18.18 or newer.

## Editing your content

- Text, projects, links and section order live in \`src/data/portfolio.json\` (\`content\`).
- Colours, fonts and layout settings live in the same file (\`design\`).
- Template code is in \`src/portfolio/\` and styles are in \`src/portfolio/portfolio.css\`.
- Images go in \`public/images/\` and are referenced as \`images/<file>\`.

## Deploying

The build output in \`dist/\` is a static site (relative asset paths), so it works on any static host.

- **Vercel / Netlify / Cloudflare Pages:** import the repository; build command \`npm run build\`, output directory \`dist\`.
- **GitHub Pages:** run \`npm run build\` and publish the \`dist\` folder (for example with the \`gh-pages\` branch or a GitHub Action).

No API keys or secrets are required or included.
`;
}

export async function buildProjectFiles(input: {
  title: string;
  content: PortfolioContent;
  design: PortfolioDesign;
  templateId: TemplateId;
}): Promise<{ files: ProjectFiles; slug: string }> {
  const slug = slugify(input.content.personal.fullName || input.title);
  const { content, asset } = extractAvatar(input.content);
  const pageTitle = [content.personal.fullName, content.personal.title].filter(Boolean).join(" — ") || input.title;
  const description = (content.hero.subheadline || content.about.body || "").replace(/\s+/g, " ").slice(0, 155);

  const files: ProjectFiles = {
    ...(await readKit()),
    "package.json": JSON.stringify(
      {
        name: `${slug}-portfolio`,
        private: true,
        version: "1.0.0",
        type: "module",
        scripts: { dev: "vite", build: "vite build", preview: "vite preview", typecheck: "tsc --noEmit" },
        dependencies: { react: "^19.0.0", "react-dom": "^19.0.0" },
        devDependencies: {
          "@types/react": "^19.0.0",
          "@types/react-dom": "^19.0.0",
          "@vitejs/plugin-react": "^4.3.4",
          typescript: "^5.6.3",
          vite: "^6.0.0",
        },
      },
      null,
      2,
    ),
    "tsconfig.json": JSON.stringify(
      {
        compilerOptions: {
          target: "ES2020",
          lib: ["ES2020", "DOM", "DOM.Iterable"],
          module: "ESNext",
          moduleResolution: "bundler",
          jsx: "react-jsx",
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          resolveJsonModule: true,
          isolatedModules: true,
          types: ["vite/client"],
        },
        include: ["src"],
      },
      null,
      2,
    ),
    "vite.config.ts": `import { defineConfig } from "vite";\nimport react from "@vitejs/plugin-react";\n\n// base "./" keeps asset paths relative so the build works on any static host or sub-path.\nexport default defineConfig({\n  base: "./",\n  plugins: [react()],\n});\n`,
    "index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(pageTitle)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="icon" type="image/svg+xml" href="icons/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="${escapeHtml(googleFontsHref(input.design))}" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
    "src/main.tsx": `import { StrictMode } from "react";\nimport { createRoot } from "react-dom/client";\nimport App from "./App";\nimport "./styles/base.css";\nimport "./portfolio/portfolio.css";\n\ncreateRoot(document.getElementById("root")!).render(\n  <StrictMode>\n    <App />\n  </StrictMode>,\n);\n`,
    "src/App.tsx": `import { PortfolioView } from "./portfolio/PortfolioView";\nimport type { PortfolioContent, PortfolioDesign, TemplateId } from "./portfolio/types";\nimport data from "./data/portfolio.json";\n\nconst content = data.content as unknown as PortfolioContent;\nconst design = data.design as unknown as PortfolioDesign;\nconst templateId = data.templateId as TemplateId;\n\nexport default function App() {\n  return <PortfolioView content={content} design={design} templateId={templateId} />;\n}\n`,
    "src/styles/base.css": `html, body { margin: 0; padding: 0; background: ${input.design.colors.background}; }\nhtml { scroll-behavior: smooth; }\n@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }\n`,
    "src/data/portfolio.json": JSON.stringify({ templateId: input.templateId, content, design: input.design }, null, 2),
    "public/icons/favicon.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${input.design.colors.primary}"/><text x="16" y="22" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="${input.design.colors.background}">${escapeHtml((content.personal.fullName[0] ?? "P").toUpperCase())}</text></svg>\n`,
    "public/assets/.gitkeep": "",
    "README.md": readme(input.title, content.personal.fullName),
    ".gitignore": "node_modules\ndist\n.DS_Store\n*.log\n.env\n.env.*\n",
  };
  if (asset) files[asset.path] = asset.data;
  else files["public/images/.gitkeep"] = "";
  return { files, slug };
}
