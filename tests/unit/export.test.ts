import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildProjectFiles } from "@/features/export/files";
import { verifyProjectBuild } from "@/features/export/service";
import { validateProject } from "@/features/export/validate";
import { createZip } from "@/features/export/zip";
import { sampleContent } from "@/features/templates/sample";
import { TEMPLATE_DESIGNS } from "@/portfolio-kit/theme";
import { TEMPLATE_IDS } from "@/portfolio-kit/types";

const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

describe("ZIP export", () => {
  it("generates a complete, valid standalone project", async () => {
    const content = sampleContent("developer-pro");
    content.personal.avatar = PIXEL;
    const { files, slug } = await buildProjectFiles({ title: "Jordan's portfolio", content, design: TEMPLATE_DESIGNS["developer-pro"], templateId: "developer-pro" });
    const result = validateProject(files);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(files["public/images/avatar.png"]).toBeInstanceOf(Buffer);
    expect(JSON.parse(String(files["src/data/portfolio.json"])).content.personal.avatar).toBe("images/avatar.png");

    const zip = await JSZip.loadAsync(await createZip(files, `${slug}-portfolio`));
    const names = Object.keys(zip.files);
    for (const required of ["package.json", "index.html", "vite.config.ts", "tsconfig.json", "README.md", ".gitignore", "src/App.tsx", "src/main.tsx", "src/portfolio/portfolio.css", "src/portfolio/layouts.tsx", "public/icons/favicon.svg"]) {
      expect(names).toContain(`${slug}-portfolio/${required}`);
    }
    const pkg = JSON.parse(await zip.file(`${slug}-portfolio/package.json`)!.async("string"));
    expect(pkg.scripts.build).toBe("vite build");
    expect(JSON.stringify(pkg)).not.toMatch(/portfoliai|next|drizzle/i);
  });

  it.each(TEMPLATE_IDS)("validates the %s export", async (id) => {
    const { files } = await buildProjectFiles({ title: "t", content: sampleContent(id), design: TEMPLATE_DESIGNS[id], templateId: id });
    expect(validateProject(files).ok).toBe(true);
  });

  it("escapes HTML in index.html metadata", async () => {
    const content = sampleContent("minimal");
    content.personal.fullName = '</title><script>alert(1)</script>';
    const { files } = await buildProjectFiles({ title: "t", content, design: TEMPLATE_DESIGNS.minimal, templateId: "minimal" });
    expect(String(files["index.html"])).not.toContain("<script>alert(1)");
  });

  it("validation catches missing files, bad JSON and leaked secrets", async () => {
    const { files } = await buildProjectFiles({ title: "t", content: sampleContent("minimal"), design: TEMPLATE_DESIGNS.minimal, templateId: "minimal" });
    const broken: Record<string, string | Buffer> = { ...files, "package.json": "{ nope" };
    delete broken["index.html"];
    broken["src/leak.ts"] = 'const k = "sk-abcdefghijklmnopqrstuvwxyz123456";';
    const r = validateProject(broken);
    expect(r.ok).toBe(false);
    expect(r.errors.join("\n")).toMatch(/index\.html/);
    expect(r.errors.join("\n")).toMatch(/package\.json is not valid JSON/);
    expect(r.errors.join("\n")).toMatch(/secret/i);
  });

  // Installs dependencies and runs `vite build` in a temp directory. Enable with VERIFY_ZIP_BUILD=1.
  it.skipIf(!process.env.VERIFY_ZIP_BUILD)("exported project installs and builds independently", async () => {
    for (const id of ["developer-pro", "corporate"] as const) {
      const { files } = await buildProjectFiles({ title: "t", content: sampleContent(id), design: TEMPLATE_DESIGNS[id], templateId: id });
      await verifyProjectBuild(files);
    }
  }, 600_000);
});
