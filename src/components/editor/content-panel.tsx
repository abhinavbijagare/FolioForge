"use client";

import { ArrowLeft, Eye, EyeOff, GripVertical, Plus, Trash2, UserRound, Wand2 } from "lucide-react";
import { Reorder, useDragControls } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { CONTENT_LISTS } from "@/components/forms/configs";
import { FieldInput, ListEditor, ObjectEditor, type Entity, type FieldDef } from "@/components/forms/entity-editor";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/modal";
import { Notice } from "@/components/ui/misc";
import { SECTION_TITLES, TEMPLATES, newCustomSection } from "@/features/templates/meta";
import { fileToAvatarDataUrl } from "@/lib/image";
import type { PortfolioContent, SectionConfig, TemplateId } from "@/portfolio-kit/types";

export type ContentSetter = (updater: (c: PortfolioContent) => PortfolioContent, key?: string) => void;

const PERSONAL: FieldDef[] = [
  { key: "fullName", label: "Full name", type: "text" },
  { key: "title", label: "Professional title", type: "text" },
  { key: "email", label: "Email", type: "text", half: true },
  { key: "phone", label: "Phone", type: "text", half: true },
  { key: "location", label: "Location", type: "text", half: true },
  { key: "website", label: "Website", type: "text", half: true },
];
const HERO: FieldDef[] = [
  { key: "eyebrow", label: "Eyebrow", type: "text" },
  { key: "headline", label: "Headline", type: "text" },
  { key: "subheadline", label: "Subheadline", type: "textarea", rows: 3 },
  { key: "primaryLabel", label: "Primary button", type: "text", half: true },
  { key: "primaryHref", label: "Primary link", type: "text", half: true, hint: "#pf-projects or a URL" },
  { key: "secondaryLabel", label: "Secondary button", type: "text", half: true },
  { key: "secondaryHref", label: "Secondary link", type: "text", half: true },
];

const LIST_KEYS = ["skills", "experience", "education", "projects", "certifications", "achievements", "services", "testimonials"] as const;

function SectionRow({ section, selected, onSelect, onToggle }: { section: SectionConfig; selected: boolean; onSelect: () => void; onToggle: () => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={section} dragListener={false} dragControls={controls} whileDrag={{ scale: 1.02, boxShadow: "0 10px 28px rgb(0 0 0 / 0.18)", zIndex: 5 }} className={`flex items-center gap-1 rounded-lg border bg-surface p-1 ${section.visible ? "border-line" : "border-dashed border-line opacity-60"} ${selected ? "ring-2 ring-accent/30" : ""}`}>
      <button type="button" aria-label={`Drag ${section.title} to reorder`} className="grid size-7 cursor-grab touch-none place-items-center rounded-md text-muted hover:bg-surface2 active:cursor-grabbing" onPointerDown={(e) => controls.start(e)}>
        <GripVertical className="size-4" />
      </button>
      <button type="button" onClick={onSelect} className="flex-1 truncate rounded-md px-1.5 py-1 text-left text-sm font-medium hover:text-accent">
        {section.title}
      </button>
      <button type="button" onClick={onToggle} aria-label={section.visible ? `Hide ${section.title}` : `Show ${section.title}`} aria-pressed={!section.visible} className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface2 hover:text-fg">
        {section.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
      </button>
    </Reorder.Item>
  );
}

function SectionForm({ id, content, set, onBack, templateId, availableResumes }: { id: string; content: PortfolioContent; set: ContentSetter; onBack: () => void; templateId: TemplateId; availableResumes: { id: string; fileName: string }[] }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const selectedResumeAvailable = availableResumes.some((resume) => resume.id === content.resumeId);
  const section = content.sections.find((s) => s.id === id);
  const isAi = content.meta.aiSections.includes(id);
  const markReviewed = () => set((c) => ({ ...c, meta: { ...c.meta, aiSections: c.meta.aiSections.filter((x) => x !== id) } }));

  let title = section?.title ?? "";
  let body: React.ReactNode = null;

  if (id === "__profile") {
    title = "Profile";
    const portraitRecommended = TEMPLATES.find((template) => template.id === templateId)?.portraitRecommended;
    body = (
      <div className="space-y-4">
        {portraitRecommended && (
          <Notice tone="info">
            This template features a prominent portrait. Add a profile photo below for the best result; it remains optional.
          </Notice>
        )}
        <div className="flex items-center gap-3">
          <div className="grid size-14 place-items-center overflow-hidden rounded-full border border-line bg-surface2 text-muted">
            {content.personal.avatar ? <img src={content.personal.avatar} alt="Profile" className="size-full object-cover" /> : <UserRound className="size-6" />}
          </div>
          <div>
            <label className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-line bg-surface px-3 text-[13px] hover:bg-surface2">
              Upload photo
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  setAvatarError("");
                  const url = await fileToAvatarDataUrl(f);
                  set((c) => ({ ...c, personal: { ...c.personal, avatar: url } }));
                } catch (err) {
                  setAvatarError(err instanceof Error ? err.message : "Could not process image");
                }
              }} />
            </label>
            {content.personal.avatar && <button type="button" className="ml-2 text-[13px] text-muted underline" onClick={() => set((c) => ({ ...c, personal: { ...c.personal, avatar: "" } }))}>Remove</button>}
            {avatarError && <p className="mt-1 text-xs text-danger">{avatarError}</p>}
          </div>
        </div>
        <div className="space-y-3 rounded-xl border border-line p-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Resume for download</span>
            <select
              value={content.resumeId ?? ""}
              onChange={(e) => {
                const resumeId = e.target.value;
                set((c) => ({ ...c, resumeId: resumeId || undefined, resumeDownloadEnabled: resumeId ? c.resumeDownloadEnabled : false }), "resumeId");
              }}
              className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm"
            >
              <option value="">No resume attached</option>
              {content.resumeId && !selectedResumeAvailable && (
                <option value={content.resumeId}>Selected resume unavailable</option>
              )}
              {availableResumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.fileName}</option>)}
            </select>
          </label>
          {availableResumes.length === 0 ? (
            <p className="text-xs text-muted">
              Upload a PDF or DOCX in <Link href="/dashboard/resumes" target="_blank" className="underline">Resumes</Link>, then reload this editor to attach it.
            </p>
          ) : null}
          {content.resumeId && selectedResumeAvailable && (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={Boolean(content.resumeDownloadEnabled)}
                onChange={(e) => set((c) => ({ ...c, resumeDownloadEnabled: e.target.checked }), "resumeDownloadEnabled")}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span>
                Allow visitors to download this resume when the portfolio is published.
                <span className="mt-0.5 block text-xs text-muted">Leave this off to keep the file private.</span>
              </span>
            </label>
          )}
          {content.resumeId && !selectedResumeAvailable && (
            <Notice tone="warn">This resume file is no longer available. Choose a stored resume or clear the selection.</Notice>
          )}
        </div>
        <ObjectEditor value={content.personal} fields={PERSONAL} onChange={(n) => set((c) => ({ ...c, personal: n as PortfolioContent["personal"] }), "personal")} />
      </div>
    );
  } else if (id === "__hero") {
    title = "Hero";
    body = <ObjectEditor value={content.hero} fields={HERO} onChange={(n) => set((c) => ({ ...c, hero: n as PortfolioContent["hero"] }), "hero")} />;
  } else if (section) {
    const type = section.type;
    if (type === "about") body = <FieldInput field={{ key: "body", label: "About text", type: "textarea", rows: 10, hint: "Separate paragraphs with a blank line." }} value={content.about.body} onChange={(v) => set((c) => ({ ...c, about: { body: String(v) } }), "about")} />;
    else if (type === "custom") body = <FieldInput field={{ key: "body", label: "Content", type: "textarea", rows: 10 }} value={content.custom.find((x) => x.id === id)?.body ?? ""} onChange={(v) => set((c) => ({ ...c, custom: c.custom.map((x) => (x.id === id ? { ...x, body: String(v) } : x)) }), `custom.${id}`)} />;
    else if (type === "contact")
      body = (
        <div className="space-y-5">
          <ObjectEditor
            value={content.contact}
            fields={[
              { key: "body", label: "Message", type: "textarea", rows: 3 },
              { key: "availability", label: "Availability", type: "text", placeholder: "Open to freelance work" },
              { key: "ctaLabel", label: "Button label", type: "text" },
            ]}
            onChange={(n) => set((c) => ({ ...c, contact: n as PortfolioContent["contact"] }), "contact")}
          />
          <div>
            <h4 className="mb-2 text-[13px] font-medium">Social links</h4>
            <ListEditor items={content.socials as unknown as Entity[]} onChange={(n) => set((c) => ({ ...c, socials: n as never }))} fields={CONTENT_LISTS.socials.fields} blank={CONTENT_LISTS.socials.blank} itemLabel={CONTENT_LISTS.socials.label} addLabel={CONTENT_LISTS.socials.add} empty={CONTENT_LISTS.socials.empty} />
          </div>
        </div>
      );
    else if ((LIST_KEYS as readonly string[]).includes(type)) {
      const cfg = CONTENT_LISTS[type];
      body = <ListEditor items={content[type as (typeof LIST_KEYS)[number]] as unknown as Entity[]} onChange={(n) => set((c) => ({ ...c, [type]: n }))} fields={cfg.fields} blank={cfg.blank} itemLabel={cfg.label} addLabel={cfg.add} empty={cfg.empty} />;
    }
  }

  return (
    <div className="p-4">
      <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> All sections
      </button>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {section && (
        <div className="mb-4">
          <TextInput label="Section heading" value={section.title} onChange={(e) => set((c) => ({ ...c, sections: c.sections.map((s) => (s.id === id ? { ...s, title: e.target.value } : s)) }), `title.${id}`)} />
        </div>
      )}
      {isAi && (
        <div className="mb-4">
          <Notice tone="warn">
            <p className="flex items-center gap-1.5 font-medium"><Wand2 className="size-4" /> Draft wording — please review</p>
            <p className="mt-1 text-muted">This text was generated from your imported facts. Check it for accuracy before publishing.</p>
            <Button size="sm" variant="secondary" className="mt-2" onClick={markReviewed}>Mark as reviewed</Button>
          </Notice>
        </div>
      )}
      {body}
      {section?.type === "custom" && (
        <>
          <Button variant="ghost" className="mt-5 text-danger" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>Delete section</Button>
          <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this section?" description="The section and its content will be removed. You can undo this with Ctrl+Z." onConfirm={() => { set((c) => ({ ...c, sections: c.sections.filter((s) => s.id !== id), custom: c.custom.filter((x) => x.id !== id) })); setConfirmDelete(false); onBack(); }} />
        </>
      )}
    </div>
  );
}

export function ContentPanel({ content, set, templateId, availableResumes }: { content: PortfolioContent; set: ContentSetter; templateId: TemplateId; availableResumes: { id: string; fileName: string }[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const hidden = content.sections.filter((s) => !s.visible);
  const knownTypes = new Set(content.sections.map((s) => s.type));
  const restorable = (Object.keys(SECTION_TITLES) as (keyof typeof SECTION_TITLES)[]).filter((t) => !knownTypes.has(t));

  if (selected) return <SectionForm id={selected} content={content} set={set} onBack={() => setSelected(null)} templateId={templateId} availableResumes={availableResumes} />;

  const basics = [
    { id: "__profile", label: "Profile & contact details" },
    { id: "__hero", label: "Hero" },
  ];
  return (
    <div className="space-y-6 p-4">
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Basics</h3>
        <div className="space-y-1.5">
          {basics.map((b) => (
            <button key={b.id} type="button" onClick={() => setSelected(b.id)} className="flex w-full items-center justify-between rounded-lg border border-line bg-surface px-3 py-2.5 text-left text-sm font-medium hover:border-accent">
              {b.label}
              {b.id === "__hero" && content.meta.aiSections.includes("hero") && <span className="text-xs text-amber-600">Review</span>}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Sections</h3>
          <span className="text-xs text-muted">Drag to reorder</span>
        </div>
        <Reorder.Group axis="y" values={content.sections} onReorder={(next) => set((c) => ({ ...c, sections: next }))} className="space-y-1.5">
          {content.sections.map((s) => (
            <SectionRow key={s.id} section={s} selected={false} onSelect={() => setSelected(s.id)} onToggle={() => set((c) => ({ ...c, sections: c.sections.map((x) => (x.id === s.id ? { ...x, visible: !x.visible } : x)) }))} />
          ))}
        </Reorder.Group>
        {hidden.length > 0 && <p className="mt-2 text-xs text-muted">{hidden.length} hidden — use the eye icon to restore.</p>}
      </div>
      <div className="space-y-2">
        <Button variant="secondary" className="w-full" icon={<Plus className="size-4" />} onClick={() => { const { section, body } = newCustomSection(); set((c) => ({ ...c, sections: [...c.sections, section], custom: [...c.custom, body] })); setSelected(section.id); }}>
          Add custom section
        </Button>
        {restorable.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="w-full text-xs text-muted">Restore removed sections</span>
            {restorable.map((t) => (
              <button key={t} type="button" className="rounded-full border border-line px-2.5 py-1 text-xs hover:border-accent hover:text-accent" onClick={() => set((c) => ({ ...c, sections: [...c.sections, { id: t, type: t, title: SECTION_TITLES[t], visible: true }] }))}>
                + {SECTION_TITLES[t]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
