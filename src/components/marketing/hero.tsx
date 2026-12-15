"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { TEMPLATES } from "@/features/templates/meta";
import { sampleContent } from "@/features/templates/sample";
import { FONT_OPTIONS, TEMPLATE_DESIGNS, contrastRatio } from "@/portfolio-kit/theme";
import { PortfolioView } from "@/portfolio-kit/PortfolioView";
import type { PortfolioDesign, TemplateId } from "@/portfolio-kit/types";

const sections = [
  { id: "top", label: "Overview" },
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
];

const palettes = [
  { name: "Mint", dark: "#58e6a9", light: "#146c58", preview: "#58e6a9" },
  { name: "Blue", dark: "#86baff", light: "#285f9e", preview: "#4386d9" },
  { name: "Gold", dark: "#f8c56a", light: "#815200", preview: "#d19a3b" },
  { name: "Violet", dark: "#c5a5ff", light: "#6741a5", preview: "#9170d5" },
  { name: "Rose", dark: "#ff9aa9", light: "#a62945", preview: "#d75e76" },
];

function ProductPreview() {
  const [templateId, setTemplateId] = useState<TemplateId>("developer-pro");
  const [design, setDesign] = useState<PortfolioDesign>(() => structuredClone(TEMPLATE_DESIGNS["developer-pro"]));
  const [activeSection, setActiveSection] = useState("top");
  const previewRef = useRef<HTMLDivElement>(null);
  const content = sampleContent(templateId);
  const isDark = contrastRatio("#ffffff", design.colors.background) > 3;

  const selectSection = (id: string) => {
    setActiveSection(id);
    const preview = previewRef.current;
    const target = preview?.querySelector<HTMLElement>(`#pf-${id}`);
    if (!preview || !target) return;
    const top = target.getBoundingClientRect().top - preview.getBoundingClientRect().top + preview.scrollTop;
    preview.scrollTo({ top, behavior: "smooth" });
  };

  const selectTemplate = (id: TemplateId) => {
    setTemplateId(id);
    setDesign(structuredClone(TEMPLATE_DESIGNS[id]));
    setActiveSection("top");
    previewRef.current?.scrollTo({ top: 0 });
  };

  const applyPalette = (color: string) => {
    setDesign((current) => ({ ...current, colors: { ...current.colors, primary: color, accent: color } }));
  };

  return (
    <div className="relative mx-auto mt-16 max-w-5xl">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
          <span className="size-2.5 rounded-full bg-line" />
          <div className="mx-auto rounded-md bg-surface2 px-24 py-1 text-[11px] text-muted max-sm:px-8">folioforge.app/editor</div>
        </div>
        <div className="grid md:grid-cols-[145px_minmax(0,1fr)_190px]">
          <nav className="border-b border-line p-3 text-xs md:border-b-0 md:border-r" aria-label="Preview sections">
            <p className="px-2 pb-2 font-medium text-muted">SECTIONS</p>
            <div className="flex gap-1 overflow-x-auto md:flex-col">
              {sections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  aria-pressed={activeSection === section.id}
                  onClick={() => selectSection(section.id)}
                  className={`shrink-0 rounded-md px-2 py-1.5 text-left transition-colors ${activeSection === section.id ? "bg-accent/10 font-medium text-accent" : "text-muted hover:bg-surface2 hover:text-fg"}`}
                >
                  {section.label}
                </button>
              ))}
            </div>
          </nav>
          <div className="min-w-0 bg-surface2 p-3 md:p-4">
            <div
              ref={previewRef}
              className="h-[320px] overflow-auto rounded-lg border border-line bg-bg shadow-sm sm:h-[370px]"
              role="region"
              aria-label="Interactive portfolio preview"
            >
              <PortfolioView content={content} design={design} templateId={templateId} />
            </div>
          </div>
          <div className="space-y-4 border-t border-line p-3 text-xs md:border-l md:border-t-0">
            <p className="px-1 font-medium text-muted">DESIGN</p>
            <label className="block">
              <span className="mb-1.5 block text-muted">Template</span>
              <select
                aria-label="Preview template"
                value={templateId}
                onChange={(event) => selectTemplate(event.target.value as TemplateId)}
                className="h-9 w-full rounded-md border border-line bg-surface px-2 text-xs"
              >
                {TEMPLATES.map((template) => (
                  <option key={template.id} value={template.id}>{template.name}</option>
                ))}
              </select>
            </label>
            <div>
              <p className="mb-1.5 px-1 text-muted">Colour theme</p>
              <div className="flex gap-1.5 px-1">
                {palettes.map((palette) => {
                  const color = isDark ? palette.dark : palette.light;
                  return (
                    <button
                      key={palette.name}
                      type="button"
                      title={`${palette.name} colour theme`}
                      aria-label={`Use ${palette.name} colour theme`}
                      aria-pressed={design.colors.primary === color}
                      onClick={() => applyPalette(color)}
                      className={`size-6 rounded-md border border-line transition-transform hover:scale-110 ${design.colors.primary === color ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""}`}
                      style={{ background: palette.preview }}
                    />
                  );
                })}
              </div>
              <p className="mt-1 px-1 text-[10px] text-muted">{palettes.find((palette) => design.colors.primary === (isDark ? palette.dark : palette.light))?.name ?? "Custom"}</p>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-muted">Heading font</span>
              <select
                aria-label="Preview heading font"
                value={design.headingFont}
                onChange={(event) => setDesign((current) => ({ ...current, headingFont: event.target.value }))}
                className="h-9 w-full rounded-md border border-line bg-surface px-2 text-xs"
              >
                {FONT_OPTIONS.map((font) => (
                  <option key={font.key} value={font.key}>{font.label}</option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend className="mb-1.5 px-1 text-muted">Layout</legend>
              <div className="grid grid-cols-3 gap-1">
                {(["left", "center", "split"] as const).map((layout) => (
                  <button
                    key={layout}
                    type="button"
                    aria-label={`${layout[0].toUpperCase()}${layout.slice(1)} hero layout`}
                    aria-pressed={design.heroLayout === layout}
                    onClick={() => setDesign((current) => ({ ...current, heroLayout: layout }))}
                    className={`rounded-md border px-1 py-2 capitalize transition-colors ${design.heroLayout === layout ? "border-accent text-accent" : "border-line text-muted hover:text-fg"}`}
                  >
                    {layout}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Try the controls to customize the preview. Sample edits aren&apos;t saved; start a portfolio to keep your design.</p>
    </div>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative px-5 pb-20 pt-16 sm:pt-24">
      <div className="absolute inset-0 -z-10 opacity-[0.5] [background-image:linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(70%_55%_at_50%_0%,#000,transparent)]" />
      <div className="mx-auto max-w-4xl text-center">
        <p className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
          <span className="size-1.5 rounded-full bg-accent" /> GitHub projects · LinkedIn CSV · Your details → portfolio + README
        </p>
        <h1 className="font-display text-[clamp(2.8rem,7.5vw,5.6rem)] leading-[1.02] tracking-tight">Your experience deserves a better portfolio.</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Import your GitHub projects or LinkedIn data, choose what to include, and build a polished portfolio and developer README.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/builder" className={buttonClass("primary", "lg", "group")}>
            Get started <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link href="/#templates" className={buttonClass("secondary", "lg")}>
            Explore templates
          </Link>
        </div>
      </div>
      <ProductPreview />
    </section>
  );
}
