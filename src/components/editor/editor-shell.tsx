"use client";

import { AlertCircle, ArrowLeft, Check, CloudOff, ExternalLink, FileDown, Globe, Laptop, Loader2, Maximize2, Monitor, Palette, PenLine, RefreshCw, Redo2, ScrollText, Smartphone, Tablet, Undo2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useExport } from "@/components/dashboard/use-export";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { DESIGN_FOR } from "@/features/portfolio/defaults";
import { api, errorMessage } from "@/lib/client";
import { PortfolioView } from "@/portfolio-kit/PortfolioView";
import type { PortfolioContent, PortfolioDesign, TemplateId } from "@/portfolio-kit/types";
import { ContentPanel, type ContentSetter } from "./content-panel";
import { DesignPanel, TemplatePanel } from "./design-panel";
import { useAutosave, useHistory, type SaveStatus } from "./hooks";

export interface EditorDoc {
  title: string;
  templateId: TemplateId;
  content: PortfolioContent;
  design: PortfolioDesign;
}

const DEVICES = [
  { id: "desktop", label: "Desktop", icon: Monitor, width: "100%" },
  { id: "tablet", label: "Tablet", icon: Tablet, width: "820px" },
  { id: "mobile", label: "Mobile", icon: Smartphone, width: "390px" },
] as const;

function SaveIndicator({ status, error, onRetry }: { status: SaveStatus; error: string; onRetry: () => void }) {
  const map = {
    saved: { icon: <Check className="size-3.5 text-success" />, text: "Saved" },
    unsaved: { icon: <span className="size-2 rounded-full bg-amber-500" />, text: "Unsaved changes" },
    saving: { icon: <Loader2 className="size-3.5 animate-spin" />, text: "Saving…" },
    error: { icon: <CloudOff className="size-3.5 text-danger" />, text: "Not saved" },
  }[status];
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted" role="status" aria-live="polite" title={status === "error" ? error : undefined}>
      {map.icon}
      <span className={status === "error" ? "text-danger" : ""}>{map.text}</span>
      {status === "error" && (
        <button onClick={onRetry} className="underline">
          Retry
        </button>
      )}
    </div>
  );
}

export function EditorShell({ id, slug, initial, initialStatus, availableResumes }: { id: string; slug: string; initial: EditorDoc; initialStatus: "draft" | "published"; availableResumes: { id: string; fileName: string }[] }) {
  const { toast } = useToast();
  const { exportZip, busyId } = useExport();
  const { state: doc, set, undo, redo, canUndo, canRedo } = useHistory<EditorDoc>(initial);
  const { status, error, saveNow } = useAutosave(doc, `/api/portfolio/${id}`, (d) => ({ title: d.title, templateId: d.templateId, content: d.content, design: d.design }));
  const [device, setDevice] = useState<(typeof DEVICES)[number]["id"]>("desktop");
  const [leftTab, setLeftTab] = useState<"content">("content");
  const [rightTab, setRightTab] = useState<"design" | "template">("design");
  const [mobileTab, setMobileTab] = useState<"content" | "preview" | "design">("preview");
  const [refreshKey, setRefreshKey] = useState(0);
  const [published, setPublished] = useState(initialStatus === "published");
  const [publishing, setPublishing] = useState(false);

  const setContent: ContentSetter = useCallback((updater, key = "") => set((d) => ({ ...d, content: updater(d.content) }), key ? `content.${key}` : ""), [set]);
  const setDesign = useCallback((updater: (d: PortfolioDesign) => PortfolioDesign, key = "") => set((d) => ({ ...d, design: updater(d.design) }), key ? `design.${key}` : ""), [set]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const tag = (e.target as HTMLElement).tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA";
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveNow();
      } else if (mod && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y" && !typing) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, saveNow]);

  const togglePublish = async () => {
    setPublishing(true);
    try {
      if (!(await saveNow())) throw new Error("Save your latest changes before publishing.");
      const next = !published;
      await api(`/api/portfolio/${id}`, { method: "PATCH", body: { status: next ? "published" : "draft" } });
      setPublished(next);
      toast(next ? "Published. Your site is live at the public link." : "Unpublished. The public link no longer works.", "success");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setPublishing(false);
    }
  };

  const download = async () => {
    if (await saveNow()) await exportZip(id);
    else toast("Couldn't save your latest changes, so the export was cancelled.", "error");
  };

  const iconBtn = "grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface2 hover:text-fg disabled:opacity-35";
  const showLeft = mobileTab === "content";
  const showCenter = mobileTab === "preview";
  const showRight = mobileTab === "design";
  const width = DEVICES.find((d) => d.id === device)!.width;
  const previewContent = doc.content.resumeId && doc.content.resumeDownloadEnabled
    ? { ...doc.content, resumeDownloadUrl: `/api/resume/${doc.content.resumeId}/download` }
    : doc.content;

  return (
    <div className="flex h-dvh flex-col bg-bg">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
        <Link href="/dashboard" className={iconBtn} aria-label="Back to dashboard" title="Back to dashboard">
          <ArrowLeft className="size-4" />
        </Link>
        <input aria-label="Portfolio title" value={doc.title} maxLength={100} onChange={(e) => set((d) => ({ ...d, title: e.target.value }), "title")} className="h-8 w-28 min-w-0 rounded-md border border-transparent bg-transparent px-2 text-sm font-medium hover:border-line focus:border-accent focus:outline-none sm:w-56" />
        <SaveIndicator status={status} error={error} onRetry={() => void saveNow()} />
        <div className="ml-1 hidden items-center sm:flex">
          <button className={iconBtn} onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
            <Undo2 className="size-4" />
          </button>
          <button className={iconBtn} onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
            <Redo2 className="size-4" />
          </button>
        </div>
        <div className="mx-auto hidden items-center gap-0.5 rounded-lg bg-surface2 p-0.5 lg:flex" role="radiogroup" aria-label="Preview device">
          {DEVICES.map((d) => (
            <button key={d.id} role="radio" aria-checked={device === d.id} onClick={() => setDevice(d.id)} className={`flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs ${device === d.id ? "bg-surface font-medium shadow-sm" : "text-muted"}`}>
              <d.icon className="size-3.5" /> {d.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <button className={iconBtn} onClick={() => setRefreshKey((k) => k + 1)} aria-label="Refresh preview" title="Refresh preview">
            <RefreshCw className="size-4" />
          </button>
          <Link href={`/portfolio/${id}/preview`} target="_blank" className={`${iconBtn} hidden sm:grid`} aria-label="Open full-screen preview" title="Full-screen preview (saved version)">
            <Maximize2 className="size-4" />
          </Link>
          <Link href={`/dashboard/readme?portfolio=${id}`} className={`${iconBtn} hidden sm:grid`} aria-label="Open README generator" title="README generator">
            <ScrollText className="size-4" />
          </Link>
          {published && (
            <Link href={`/p/${slug}`} target="_blank" className={`${iconBtn} hidden sm:grid`} aria-label="View published site" title="View published site">
              <ExternalLink className="size-4" />
            </Link>
          )}
          <Button size="sm" variant="secondary" loading={publishing} onClick={togglePublish} icon={<Globe className="size-4" />} className="hidden md:inline-flex">
            {published ? "Unpublish" : "Publish"}
          </Button>
          <Button size="sm" loading={busyId === id} onClick={download} icon={<FileDown className="size-4" />}>
            <span className="hidden sm:inline">Download ZIP</span>
            <span className="sm:hidden">ZIP</span>
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[340px_1fr_320px]">
        <aside className={`${showLeft ? "block" : "hidden"} min-h-0 overflow-y-auto border-r border-line bg-surface lg:block`} aria-label="Content">
          <div className="sticky top-0 z-10 border-b border-line bg-surface px-4 py-3 text-sm font-semibold">Content</div>
          <ContentPanel content={doc.content} set={setContent} templateId={doc.templateId} availableResumes={availableResumes} />
        </aside>

        <section className={`${showCenter ? "block" : "hidden"} min-h-0 overflow-auto bg-surface2 p-0 lg:block lg:p-5`} aria-label="Live preview">
          <div className={`mx-auto h-full overflow-hidden bg-bg transition-[max-width] duration-300 ease-out lg:rounded-xl lg:border lg:border-line lg:shadow-card`} style={{ maxWidth: width }}>
            <div className="h-full overflow-y-auto" key={refreshKey}>
              <PortfolioView content={previewContent} design={doc.design} templateId={doc.templateId} />
            </div>
          </div>
        </section>

        <aside className={`${showRight ? "block" : "hidden"} min-h-0 overflow-y-auto border-l border-line bg-surface lg:block`} aria-label="Design">
          <div className="sticky top-0 z-10 flex border-b border-line bg-surface" role="tablist">
            {(["design", "template"] as const).map((t) => (
              <button key={t} role="tab" aria-selected={rightTab === t} onClick={() => setRightTab(t)} className={`flex-1 px-4 py-3 text-sm font-semibold capitalize ${rightTab === t ? "border-b-2 border-accent" : "text-muted"}`}>
                {t}
              </button>
            ))}
          </div>
          {rightTab === "design" ? (
            <DesignPanel design={doc.design} set={setDesign} templateId={doc.templateId} onReset={() => set((d) => ({ ...d, design: DESIGN_FOR(d.templateId) }))} />
          ) : (
            <TemplatePanel
              templateId={doc.templateId}
              content={doc.content}
              onSelect={(t) => {
                set((d) => ({ ...d, templateId: t, design: DESIGN_FOR(t) }));
                toast("Template switched. Your content is unchanged — undo with Ctrl+Z.", "success");
              }}
            />
          )}
        </aside>
      </div>

      <nav className="grid shrink-0 grid-cols-3 border-t border-line bg-surface lg:hidden" aria-label="Editor panels">
        {[
          { id: "content", label: "Content", icon: PenLine },
          { id: "preview", label: "Preview", icon: Laptop },
          { id: "design", label: "Design", icon: Palette },
        ].map((t) => (
          <button key={t.id} onClick={() => setMobileTab(t.id as typeof mobileTab)} aria-current={mobileTab === t.id} className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${mobileTab === t.id ? "text-accent" : "text-muted"}`}>
            <t.icon className="size-5" />
            {t.label}
          </button>
        ))}
      </nav>
      {status === "error" && (
        <div role="alert" className="fixed bottom-20 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-danger/40 bg-surface px-3 py-2 text-sm shadow-card lg:bottom-6">
          <AlertCircle className="size-4 text-danger" /> {error || "Could not save."} Retrying automatically…
        </div>
      )}
    </div>
  );
}
