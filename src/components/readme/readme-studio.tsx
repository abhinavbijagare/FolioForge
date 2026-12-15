"use client";

import { Check, Copy, Download, FileText, RefreshCw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { SelectInput, Switch } from "@/components/ui/form";
import { Notice } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { README_SECTION_IDS, README_SECTION_LABELS, type ReadmeOptions, type ReadmeSectionId, type ReadmeStyle } from "@/features/readme/generate";
import { api, downloadText, errorMessage } from "@/lib/client";

interface Props {
  portfolios: { id: string; title: string }[];
  selectedId: string;
  initialMarkdown: string;
  initialReadmeId: string | null;
  initialOptions: ReadmeOptions;
}

export function ReadmeStudio({ portfolios, selectedId, initialMarkdown, initialReadmeId, initialOptions }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [options, setOptions] = useState(initialOptions);
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [readmeId, setReadmeId] = useState(initialReadmeId);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<"" | "generate" | "save" | ReadmeSectionId>("");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const generate = async (only?: ReadmeSectionId[]) => {
    setBusy(only?.length === 1 ? only[0] : "generate");
    setError("");
    try {
      const r = await api<{ id: string | null; markdown: string }>("/api/readme/generate", { method: "POST", body: { portfolioId: selectedId, options, only, markdown: only ? markdown : undefined, save: true } });
      setMarkdown(r.markdown);
      setReadmeId(r.id);
      setDirty(false);
      toast(only ? `Regenerated “${README_SECTION_LABELS[only[0]]}”.` : "README generated from your portfolio content.", "success");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const save = async () => {
    if (!readmeId) return generate();
    setBusy("save");
    try {
      await api(`/api/readme/${readmeId}`, { method: "PATCH", body: { markdown } });
      setDirty(false);
      toast("README saved.", "success");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const clean = markdown.replace(/<!-- pf:(start|end):\w+ -->\n?/g, "");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(clean);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast("Couldn't access the clipboard. Select the text and copy it manually.", "error");
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
      <aside className="space-y-5 rounded-2xl border border-line bg-surface p-5">
        <SelectInput label="Portfolio" value={selectedId} options={portfolios.map((p) => ({ value: p.id, label: p.title }))} onChange={(e) => router.push(`/dashboard/readme?portfolio=${e.target.value}`)} />
        <SelectInput
          label="Style"
          value={options.style}
          options={[{ value: "classic", label: "Classic — headings and lists" }, { value: "minimal", label: "Minimal — concise" }, { value: "detailed", label: "Detailed — project table" }]}
          onChange={(e) => setOptions({ ...options, style: e.target.value as ReadmeStyle })}
        />
        <div>
          <p className="mb-2 text-[13px] font-medium">Sections</p>
          <ul className="space-y-1">
            {README_SECTION_IDS.map((id) => (
              <li key={id} className="flex items-center justify-between gap-2 rounded-lg px-1 py-1.5">
                <span className="text-sm">{README_SECTION_LABELS[id]}</span>
                <span className="flex items-center gap-2">
                  <button type="button" className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface2 hover:text-fg disabled:opacity-40" aria-label={`Regenerate ${README_SECTION_LABELS[id]}`} title="Regenerate this section only" disabled={!markdown || busy !== ""} onClick={() => generate([id])}>
                    <RefreshCw className={`size-3.5 ${busy === id ? "animate-spin" : ""}`} />
                  </button>
                  <Switch label={`Include ${README_SECTION_LABELS[id]}`} checked={options.sections[id]} onChange={(v) => setOptions({ ...options, sections: { ...options.sections, [id]: v } })} />
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm">Skills as badges <span className="block text-xs text-muted">Uses shields.io images</span></span>
          <Switch label="Skills as badges" checked={options.skillBadges} onChange={(v) => setOptions({ ...options, skillBadges: v })} />
        </div>
        {options.sections.stats && (
          <>
            <label className="block text-[13px] font-medium">
              GitHub username (for the stats card)
              <input value={options.githubUsername} onChange={(e) => setOptions({ ...options, githubUsername: e.target.value })} className="mt-1.5 h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm" />
            </label>
            <Notice tone="warn">The stats card is an image served by a third-party service (github-readme-stats). Only enable it if you want that dependency.</Notice>
          </>
        )}
        <Button className="w-full" onClick={() => generate()} loading={busy === "generate"} icon={<FileText className="size-4" />}>
          {markdown ? "Regenerate everything" : "Generate README"}
        </Button>
        {markdown && <p className="text-xs text-muted">Regenerating everything replaces manual edits. Use the ↻ buttons to refresh a single section instead.</p>}
      </aside>

      <section className="min-w-0 rounded-2xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-3">
          <div className="flex rounded-lg bg-surface2 p-0.5" role="tablist">
            {(["edit", "preview"] as const).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 text-sm capitalize ${tab === t ? "bg-surface font-medium shadow-sm" : "text-muted"}`}>
                {t === "edit" ? "Markdown" : "Preview"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {dirty && <span className="text-xs text-amber-600">Unsaved edits</span>}
            <Button size="sm" variant="secondary" onClick={copy} disabled={!markdown} icon={copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}>
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button size="sm" variant="secondary" disabled={!markdown} onClick={() => downloadText("README.md", clean)} icon={<Download className="size-4" />}>
              Download
            </Button>
            <Button size="sm" onClick={save} loading={busy === "save"} disabled={!markdown || !dirty} icon={<Save className="size-4" />}>
              Save
            </Button>
          </div>
        </div>
        {error && <div className="p-3"><Notice tone="error">{error}</Notice></div>}
        {!markdown ? (
          <div className="grid min-h-[360px] place-items-center p-8 text-center text-sm text-muted">Choose your options and generate a README from this portfolio&apos;s verified content.</div>
        ) : tab === "edit" ? (
          <textarea aria-label="README markdown" value={markdown} onChange={(e) => { setMarkdown(e.target.value); setDirty(true); }} spellCheck={false} className="block min-h-[520px] w-full resize-y rounded-b-2xl bg-transparent p-4 font-mono text-[13px] leading-relaxed focus:outline-none" />
        ) : (
          <div className="prose-md min-h-[520px] overflow-auto p-6 text-[15px]">
            <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
              {clean}
            </ReactMarkdown>
          </div>
        )}
      </section>
    </div>
  );
}
