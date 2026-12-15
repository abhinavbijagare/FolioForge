"use client";

import { Download, FileText, Loader2, Plus, Printer, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/brand";
import { SourceImport } from "@/components/guest/source-import";
import { applyGithubSelection, applyLinkedInSelection, type GithubSelection, type LinkedInSelection } from "@/features/imports/apply";
import { defaultReadmeOptions, generateReadme } from "@/features/readme/generate";
import { parseGithubUsername, parseLinkedInUrl } from "@/features/github/url";
import { defaultSections, emptyContent, TEMPLATES } from "@/features/templates/meta";
import { uid } from "@/lib/id";
import { downloadText } from "@/lib/client";
import { fileToAvatarDataUrl } from "@/lib/image";
import { PortfolioView } from "@/portfolio-kit/PortfolioView";
import { FONT_OPTIONS, TEMPLATE_DESIGNS } from "@/portfolio-kit/theme";
import { TEMPLATE_IDS, type PortfolioContent, type PortfolioDesign, type ProjectItem, type TemplateId } from "@/portfolio-kit/types";
import { contentSchema, designSchema } from "@/schemas/portfolio";

const STORAGE_KEY = "folioforge.local-portfolio.v1";

interface LocalDraft {
  content: PortfolioContent;
  design: PortfolioDesign;
  templateId: TemplateId;
}

function isLocalDraft(value: unknown): value is LocalDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Record<string, unknown>;
  return (
    contentSchema.safeParse(draft.content).success &&
    designSchema.safeParse(draft.design).success &&
    typeof draft.templateId === "string" &&
    (TEMPLATE_IDS as readonly string[]).includes(draft.templateId)
  );
}

function InputField({ label, value, onChange, multiline = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {multiline ? (
        <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={4} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent" />
      ) : (
        <input value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm outline-none focus:border-accent" />
      )}
    </label>
  );
}

export function LocalBuilder({ initialTemplate }: { initialTemplate: TemplateId }) {
  const [templateId, setTemplateId] = useState<TemplateId>(initialTemplate);
  const [content, setContent] = useState<PortfolioContent>(() => emptyContent(initialTemplate));
  const [design, setDesign] = useState<PortfolioDesign>(() => structuredClone(TEMPLATE_DESIGNS[initialTemplate]));
  const [loaded, setLoaded] = useState(false);
  const [restoreError, setRestoreError] = useState("");
  const [saveMessage, setSaveMessage] = useState("Loading local draft…");
  const [imageError, setImageError] = useState("");
  const [backupError, setBackupError] = useState("");
  const [downloadingProject, setDownloadingProject] = useState(false);
  const backupInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (!isLocalDraft(parsed)) throw new Error("Saved draft has an unsupported format.");
        // Read browser storage after hydration to keep server and initial client markup consistent.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setContent(parsed.content);
        setDesign(parsed.design);
        setTemplateId(parsed.templateId);
      }
    } catch {
      setRestoreError("Your saved draft couldn't be read. Start a fresh draft to replace it.");
      setSaveMessage("Draft not loaded");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded || restoreError) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ content, design, templateId } satisfies LocalDraft));
        setSaveMessage("Saved in this browser");
      } catch {
        setSaveMessage("Couldn't save locally — download a backup");
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [content, design, loaded, restoreError, templateId]);

  const updatePersonal = (key: keyof PortfolioContent["personal"], value: string) => {
    setContent((current) => ({ ...current, personal: { ...current.personal, [key]: value } }));
  };
  const updateHero = (key: keyof PortfolioContent["hero"], value: string) => {
    setContent((current) => ({ ...current, hero: { ...current.hero, [key]: value } }));
  };
  const applyGithub = (selection: GithubSelection) => {
    const result = applyGithubSelection(content, selection);
    setContent(result.content);
    const notices = [`${result.addedProjects} project${result.addedProjects === 1 ? "" : "s"} added`, `${result.updatedProjects} existing project${result.updatedProjects === 1 ? "" : "s"} updated`];
    if (result.skipped) notices.push(`${result.skipped} item${result.skipped === 1 ? "" : "s"} skipped because a portfolio section reached its limit`);
    return `GitHub import applied: ${notices.join(", ")}.`;
  };
  const applyLinkedIn = (selection: LinkedInSelection) => {
    const result = applyLinkedInSelection(content, selection);
    setContent(result.content);
    const notices = [
      ...(result.addedExperience ? [`${result.addedExperience} experience`] : []),
      ...(result.addedEducation ? [`${result.addedEducation} education`] : []),
      ...(result.addedSkills ? [`${result.addedSkills} skills`] : []),
      ...(result.addedCertifications ? [`${result.addedCertifications} certifications`] : []),
    ];
    if (selection.profileUrl) notices.push("LinkedIn profile link saved");
    if (result.skipped) notices.push(`${result.skipped} skipped because of duplicates or section limits`);
    return `LinkedIn import applied: ${notices.join(", ") || "no changes"}.`;
  };
  const addProject = () => {
    const project: ProjectItem = { id: Math.random().toString(36).slice(2), name: "", description: "", url: "", repo: "", tags: [], featured: false };
    setContent((current) => ({ ...current, projects: [...current.projects, project], sections: current.sections.map((section) => section.type === "projects" ? { ...section, visible: true } : section) }));
  };
  const updateProject = (id: string, patch: Partial<ProjectItem>) => {
    setContent((current) => ({ ...current, projects: current.projects.map((project) => project.id === id ? { ...project, ...patch } : project) }));
  };
  const startFresh = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      setTemplateId(initialTemplate);
      setContent(emptyContent(initialTemplate));
      setDesign(structuredClone(TEMPLATE_DESIGNS[initialTemplate]));
      setRestoreError("");
      setSaveMessage("New local draft");
    } catch {
      setSaveMessage("Couldn't clear the saved draft in this browser");
    }
  };
  const restoreBackup = async (file?: File) => {
    if (!file) return;
    try {
      let parsed: unknown;
      if (/\.zip$/i.test(file.name) || file.type === "application/zip") {
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        const dataFile = Object.values(zip.files).find((entry) => !entry.dir && entry.name.endsWith("/src/data/portfolio.json")) ??
          zip.file("src/data/portfolio.json");
        if (!dataFile) throw new Error("This project ZIP does not contain the FolioForge portfolio data.");
        parsed = JSON.parse(await dataFile.async("string"));
      } else {
        parsed = JSON.parse(await file.text());
      }
      if (!isLocalDraft(parsed)) throw new Error("This file is not a valid FolioForge portfolio backup.");
      setContent(parsed.content);
      setDesign(parsed.design);
      setTemplateId(parsed.templateId);
      setRestoreError("");
      setBackupError("");
      setSaveMessage("Backup restored");
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : "Could not restore this backup file.");
    }
  };
  const downloadProject = async () => {
    setDownloadingProject(true);
    setBackupError("");
    try {
      const response = await fetch("/api/export/local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: content.personal.fullName ? `${content.personal.fullName}'s portfolio` : "My portfolio", templateId, content, design }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error?.message || "Could not create the portfolio project.");
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const match = /filename="([^"]+)"/.exec(disposition);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = match?.[1] || "folioforge-portfolio.zip";
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setBackupError(error instanceof Error ? error.message : "Could not download the portfolio project.");
    } finally {
      setDownloadingProject(false);
    }
  };
  const downloadReadme = () => downloadText("README.md", generateReadme(content, defaultReadmeOptions()));
  const skills = content.skills.flatMap((group) => group.items).join(", ");

  return (
    <div className="min-h-dvh bg-bg">
      <header className="guest-controls sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur sm:px-6">
        <Logo />
        <p className="text-xs text-muted" role="status" aria-live="polite">{saveMessage} · private to this browser</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={downloadReadme} icon={<FileText className="size-4" />}>README</Button>
          <Button size="sm" variant="secondary" loading={downloadingProject} onClick={() => void downloadProject()} icon={downloadingProject ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}>Project ZIP</Button>
          <Button size="sm" variant="secondary" onClick={() => backupInput.current?.click()} icon={<Upload className="size-4" />}>Import</Button>
          <Button size="sm" onClick={() => window.print()} icon={<Printer className="size-4" />}>Print / Save PDF</Button>
          <input ref={backupInput} type="file" accept=".zip,.json,application/zip,application/json" className="sr-only" aria-label="Import portfolio backup" onChange={(event) => { void restoreBackup(event.target.files?.[0]); event.target.value = ""; }} />
        </div>
      </header>

      <div className="guest-workspace mx-auto grid max-w-[1600px] gap-5 p-4 lg:grid-cols-[360px_minmax(0,1fr)] lg:p-6">
        <aside className="guest-controls space-y-5 rounded-2xl border border-line bg-surface p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">No account needed</p>
            <h1 className="mt-1 text-2xl font-semibold">Build your portfolio</h1>
            <p className="mt-2 text-sm text-muted">Your draft stays in this browser. Download a ready-to-run ZIP project to keep a copy or deploy it.</p>
          </div>

          {restoreError && (
            <div className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm" role="alert">
              <p>{restoreError}</p>
              <Button size="sm" variant="secondary" className="mt-3" onClick={startFresh}>Start fresh</Button>
            </div>
          )}
          {backupError && <p className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{backupError}</p>}

          <SourceImport
            initialGithubUrl={content.socials.find((social) => social.label.toLowerCase() === "github")?.url ?? (parseGithubUsername(content.personal.website) ? content.personal.website : "")}
            initialLinkedInUrl={content.socials.find((social) => social.label.toLowerCase() === "linkedin")?.url ?? parseLinkedInUrl(content.personal.website) ?? ""}
            onApplyGithub={applyGithub}
            onApplyLinkedIn={applyLinkedIn}
          />

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Template</span>
            <select
              value={templateId}
              onChange={(event) => {
                const next = event.target.value as TemplateId;
                setTemplateId(next);
                setDesign(structuredClone(TEMPLATE_DESIGNS[next]));
                setContent((current) => ({ ...current, sections: defaultSections(next) }));
              }}
              className="h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm"
            >
              {TEMPLATES.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
            </select>
          </label>

          <section className="space-y-3 border-t border-line pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Profile</h2>
            <InputField label="Full name" value={content.personal.fullName} onChange={(value) => updatePersonal("fullName", value)} />
            <InputField label="Professional title" value={content.personal.title} onChange={(value) => updatePersonal("title", value)} />
            <div className="grid grid-cols-2 gap-3">
              <InputField label="Email" value={content.personal.email} onChange={(value) => updatePersonal("email", value)} />
              <InputField label="Location" value={content.personal.location} onChange={(value) => updatePersonal("location", value)} />
            </div>
            <InputField label="Website" value={content.personal.website} onChange={(value) => updatePersonal("website", value)} />
            <div className="flex items-center gap-3">
              {content.personal.avatar ? (
                <Image src={content.personal.avatar} alt="Profile preview" width={56} height={56} unoptimized className="size-14 rounded-full object-cover" />
              ) : (
                <span className="grid size-14 place-items-center rounded-full border border-dashed border-line text-xs text-muted">Photo</span>
              )}
              <label className="cursor-pointer rounded-lg border border-line px-3 py-2 text-sm hover:bg-surface2">
                Upload profile photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="sr-only"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!file) return;
                    try {
                      setImageError("");
                      updatePersonal("avatar", await fileToAvatarDataUrl(file));
                    } catch (error) {
                      setImageError(error instanceof Error ? error.message : "Could not process this image.");
                    }
                  }}
                />
              </label>
            </div>
            {imageError && <p className="text-xs text-danger">{imageError}</p>}
          </section>

          <section className="space-y-3 border-t border-line pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Introduction</h2>
            <InputField label="Headline" value={content.hero.headline} onChange={(value) => updateHero("headline", value)} />
            <InputField label="Short introduction" multiline value={content.hero.subheadline} onChange={(value) => updateHero("subheadline", value)} />
            <InputField label="About" multiline value={content.about.body} onChange={(value) => setContent((current) => ({ ...current, about: { body: value } }))} />
            <InputField
              label="Skills (comma separated)"
              value={skills}
              onChange={(value) => {
                const items = value.split(",").map((skill) => skill.trim()).filter(Boolean);
                setContent((current) => ({ ...current, skills: items.length ? [{ id: "local-skills", name: "Skills", items }] : [] }));
              }}
            />
          </section>

          <section className="space-y-3 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Projects</h2>
              <button type="button" onClick={addProject} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10"><Plus className="size-3.5" /> Add</button>
            </div>
            {content.projects.map((project, index) => (
              <div key={project.id} className="space-y-3 rounded-xl border border-line p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-muted">Project {index + 1}</p>
                  <button type="button" onClick={() => setContent((current) => ({ ...current, projects: current.projects.filter((item) => item.id !== project.id) }))} aria-label={`Remove project ${index + 1}`} className="rounded p-1 text-muted hover:text-danger"><Trash2 className="size-4" /></button>
                </div>
                <InputField label="Name" value={project.name} onChange={(value) => updateProject(project.id, { name: value })} />
                <InputField label="Description" multiline value={project.description} onChange={(value) => updateProject(project.id, { description: value })} />
                <InputField label="Project URL" value={project.url} onChange={(value) => updateProject(project.id, { url: value })} />
              </div>
            ))}
            {content.projects.length === 0 && <p className="text-xs text-muted">Add a project to show your work.</p>}
          </section>

          <section className="space-y-3 border-t border-line pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Style</h2>
            <label className="flex items-center justify-between text-sm">
              Accent colour
              <input type="color" value={design.colors.accent} onChange={(event) => setDesign((current) => ({ ...current, colors: { ...current.colors, accent: event.target.value, primary: event.target.value } }))} className="size-9 cursor-pointer rounded border border-line bg-transparent p-1" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Heading font</span>
              <select value={design.headingFont} onChange={(event) => setDesign((current) => ({ ...current, headingFont: event.target.value }))} className="h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm">
                {FONT_OPTIONS.map((font) => <option key={font.key} value={font.key}>{font.label}</option>)}
              </select>
            </label>
          </section>
        </aside>

        <main className="guest-preview-shell min-w-0 overflow-auto rounded-2xl border border-line bg-surface2">
          <PortfolioView content={content} design={design} templateId={templateId} />
        </main>
      </div>
    </div>
  );
}
