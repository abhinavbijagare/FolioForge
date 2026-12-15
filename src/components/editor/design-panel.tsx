"use client";

import { AlertTriangle, Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { ScaledPreview } from "@/components/portfolio/scaled-preview";
import { ConfirmDialog } from "@/components/ui/modal";
import { TEMPLATES } from "@/features/templates/meta";
import { FONT_OPTIONS, TEMPLATE_DESIGNS, contrastRatio } from "@/portfolio-kit/theme";
import type { PortfolioContent, PortfolioDesign, TemplateId } from "@/portfolio-kit/types";

type Setter = (updater: (d: PortfolioDesign) => PortfolioDesign, key?: string) => void;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line px-4 py-5">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Range({ label, value, min, max, step, unit = "", onChange }: { label: string; value: number; min: number; max: number; step: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex justify-between text-[13px] font-medium">
        {label}
        <span className="font-mono text-xs text-muted">
          {value}
          {unit}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
    </label>
  );
}

function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-surface2 p-1">
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={`rounded-md px-2 py-1.5 text-xs transition-colors ${value === o.value ? "bg-surface font-medium shadow-sm" : "text-muted hover:text-fg"}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const HEX = /^#[0-9a-fA-F]{6}$/;

function ColorField({ label, value, onChange, against, min }: { label: string; value: string; onChange: (v: string) => void; against?: string; min?: number }) {
  const [text, setText] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value);
  }
  const ratio = against ? contrastRatio(value, against) : null;
  const low = ratio !== null && min !== undefined && ratio < min;
  return (
    <div>
      <div className="flex items-center gap-2">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} colour picker`} className="size-8 shrink-0 cursor-pointer rounded-md border border-line bg-transparent p-0.5" />
        <span className="flex-1 text-[13px] font-medium">{label}</span>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (HEX.test(e.target.value)) onChange(e.target.value.toLowerCase());
          }}
          aria-label={`${label} hex value`}
          maxLength={7}
          className="h-8 w-[88px] rounded-md border border-line bg-surface px-2 font-mono text-xs"
        />
      </div>
      {ratio !== null && (
        <p className={`mt-1 flex items-center gap-1 pl-10 text-[11px] ${low ? "text-danger" : "text-muted"}`}>
          {low ? <AlertTriangle className="size-3" /> : <Check className="size-3 text-success" />}
          Contrast {ratio.toFixed(1)}:1 {low ? `— below the recommended ${min}:1` : "— passes"}
        </p>
      )}
    </div>
  );
}

export function DesignPanel({ design, set, templateId, onReset }: { design: PortfolioDesign; set: Setter; templateId: TemplateId; onReset: () => void }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const upd = <K extends keyof PortfolioDesign>(k: K, v: PortfolioDesign[K]) => set((d) => ({ ...d, [k]: v }), `design.${k}`);
  const col = (k: keyof PortfolioDesign["colors"], v: string) => set((d) => ({ ...d, colors: { ...d.colors, [k]: v } }), `color.${k}`);
  const fonts = FONT_OPTIONS.map((f) => ({ value: f.key, label: f.label }));
  const c = design.colors;
  return (
    <div>
      <Group title="Typography">
        <Select label="Heading font" value={design.headingFont} options={fonts} onChange={(v) => upd("headingFont", v)} />
        <Select label="Body font" value={design.bodyFont} options={fonts} onChange={(v) => upd("bodyFont", v)} />
        <Range label="Heading size" value={design.headingScale} min={0.7} max={1.6} step={0.05} unit="×" onChange={(v) => upd("headingScale", v)} />
        <Range label="Body size" value={design.bodySize} min={13} max={22} step={1} unit="px" onChange={(v) => upd("bodySize", v)} />
        <Range label="Heading weight" value={design.headingWeight} min={300} max={900} step={100} onChange={(v) => upd("headingWeight", v)} />
        <Range label="Body weight" value={design.bodyWeight} min={300} max={700} step={100} onChange={(v) => upd("bodyWeight", v)} />
        <Range label="Line height" value={design.lineHeight} min={1.2} max={2} step={0.05} onChange={(v) => upd("lineHeight", v)} />
        <Range label="Letter spacing" value={design.letterSpacing} min={-0.05} max={0.15} step={0.005} unit="em" onChange={(v) => upd("letterSpacing", v)} />
      </Group>
      <Group title="Colours">
        <ColorField label="Background" value={c.background} onChange={(v) => col("background", v)} />
        <ColorField label="Text" value={c.text} onChange={(v) => col("text", v)} against={c.background} min={4.5} />
        <ColorField label="Primary" value={c.primary} onChange={(v) => col("primary", v)} against={c.background} min={4.5} />
        <ColorField label="Secondary" value={c.secondary} onChange={(v) => col("secondary", v)} against={c.background} min={4.5} />
        <ColorField label="Accent" value={c.accent} onChange={(v) => col("accent", v)} against={c.background} min={3} />
        <ColorField label="Surface" value={c.surface} onChange={(v) => col("surface", v)} />
        <ColorField label="Border" value={c.border} onChange={(v) => col("border", v)} />
      </Group>
      <Group title="Layout">
        <Range label="Content width" value={design.contentWidth} min={560} max={1440} step={20} unit="px" onChange={(v) => upd("contentWidth", v)} />
        <Range label="Section spacing" value={design.sectionSpacing} min={24} max={200} step={4} unit="px" onChange={(v) => upd("sectionSpacing", v)} />
        <Range label="Border radius" value={design.radius} min={0} max={40} step={1} unit="px" onChange={(v) => upd("radius", v)} />
        <Segmented label="Card style" value={design.cardStyle} onChange={(v) => upd("cardStyle", v)} options={[{ value: "flat", label: "Flat" }, { value: "outline", label: "Outline" }, { value: "raised", label: "Raised" }]} />
        <Segmented label="Navigation" value={design.navStyle} onChange={(v) => upd("navStyle", v)} options={[{ value: "bar", label: "Bar" }, { value: "minimal", label: "Minimal" }, { value: "hidden", label: "Hidden" }]} />
        <Segmented label="Hero layout" value={design.heroLayout} onChange={(v) => upd("heroLayout", v)} options={[{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "split", label: "Split" }]} />
        <Segmented label="Project grid" value={design.projectGrid} onChange={(v) => upd("projectGrid", v)} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "3", label: "3" }, { value: "list", label: "List" }]} />
        <Segmented label="Image style" value={design.imageStyle} onChange={(v) => upd("imageStyle", v)} options={[{ value: "circle", label: "Circle" }, { value: "rounded", label: "Rounded" }, { value: "square", label: "Square" }, { value: "hidden", label: "Hidden" }]} />
      </Group>
      <div className="p-4">
        <button type="button" onClick={() => setConfirmReset(true)} className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-line text-sm text-muted hover:bg-surface2 hover:text-fg">
          <RotateCcw className="size-4" /> Reset to {TEMPLATES.find((t) => t.id === templateId)?.name} defaults
        </button>
      </div>
      <ConfirmDialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset design settings?" description="Typography, colours and layout return to this template's defaults. Your content is not affected. You can undo this." confirmLabel="Reset design" danger={false} onConfirm={() => { onReset(); setConfirmReset(false); }} />
    </div>
  );
}

export function TemplatePanel({ templateId, content, onSelect }: { templateId: TemplateId; content: PortfolioContent; onSelect: (t: TemplateId) => void }) {
  return (
    <div className="space-y-3 p-4">
      <p className="text-sm text-muted">Switching templates keeps all of your content. Design settings reset to the new template&apos;s defaults (undo any time).</p>
      {TEMPLATES.map((t) => (
        <button key={t.id} type="button" onClick={() => t.id !== templateId && onSelect(t.id)} aria-pressed={t.id === templateId} className={`block w-full rounded-xl border p-1.5 text-left transition-all hover:-translate-y-0.5 ${t.id === templateId ? "border-accent ring-2 ring-accent/25" : "border-line"}`}>
          <div className="overflow-hidden rounded-lg border border-line">
            <ScaledPreview content={content} design={TEMPLATE_DESIGNS[t.id]} templateId={t.id} aspect={0.5} />
          </div>
          <p className="flex items-center justify-between px-1.5 pb-1 pt-2 text-sm font-medium">
            {t.name}
            {t.id === templateId && <Check className="size-4 text-accent" />}
          </p>
          {t.portraitRecommended && <p className="px-1.5 pb-1 text-xs text-muted">Profile photo recommended</p>}
        </button>
      ))}
    </div>
  );
}
