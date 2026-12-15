"use client";

import { CheckCircle2, FileText, Loader2, Replace, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { Notice } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/client";
import type { CandidateProfile } from "@/schemas/profile";

export interface UploadedResume {
  id: string;
  fileName: string;
  mode: "ai" | "heuristic";
  parsed: Partial<CandidateProfile>;
}

const MAX = 5 * 1024 * 1024;

function upload(file: File, onProgress: (pct: number) => void): Promise<UploadedResume> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/resume/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error("Network error while uploading. Please try again."));
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as { ok: boolean; data?: UploadedResume; error?: { message: string } };
        if (body.ok && body.data) resolve(body.data);
        else reject(new Error(body.error?.message ?? "Upload failed."));
      } catch {
        reject(new Error("The server returned an unexpected response."));
      }
    };
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}

export function ResumeUploader({ value, onChange }: { value: UploadedResume | null; onChange: (r: UploadedResume | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<"idle" | "uploading" | "parsing">("idle");
  const [pct, setPct] = useState(0);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);

  const handle = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    const ext = file.name.toLowerCase().split(".").pop();
    if (ext !== "pdf" && ext !== "docx") return setError("Only PDF and DOCX files are supported.");
    if (file.size > MAX) return setError("The file is larger than 5 MB.");
    setPhase("uploading");
    setPct(0);
    try {
      const previous = value;
      const result = await upload(file, (p) => {
        setPct(p);
        if (p >= 100) setPhase("parsing");
      });
      if (previous) api(`/api/resume/${previous.id}`, { method: "DELETE" }).catch(() => undefined);
      onChange(result);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPhase("idle");
    }
  };

  const remove = async () => {
    if (!value) return;
    try {
      await api(`/api/resume/${value.id}`, { method: "DELETE" });
      onChange(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    void handle(e.dataTransfer.files[0]);
  };

  if (phase !== "idle")
    return (
      <div className="rounded-xl border border-line p-5" role="status" aria-live="polite">
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className="size-4 animate-spin text-accent" aria-hidden />
          {phase === "uploading" ? `Uploading… ${pct}%` : "Reading your resume and extracting details…"}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface2">
          <div className={`h-full rounded-full bg-accent transition-all ${phase === "parsing" ? "w-full animate-pulse" : ""}`} style={phase === "uploading" ? { width: `${pct}%` } : undefined} />
        </div>
      </div>
    );

  return (
    <div className="space-y-3">
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-success/40 bg-success/5 p-4">
          <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{value.fileName}</p>
            <p className="text-xs text-muted">
              Parsed {value.mode === "ai" ? "with AI" : "with rule-based extraction"} · {value.parsed.experience?.length ?? 0} roles, {value.parsed.skills?.length ?? 0} skills found. You&apos;ll review everything next.
            </p>
          </div>
          <button type="button" onClick={() => input.current?.click()} className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface2 hover:text-fg" aria-label="Replace resume" title="Replace">
            <Replace className="size-4" />
          </button>
          <button type="button" onClick={remove} className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface2 hover:text-danger" aria-label="Remove resume" title="Remove and delete stored data">
            <Trash2 className="size-4" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition-colors ${drag ? "border-accent bg-accent/5" : "border-line"}`}
        >
          <UploadCloud className="mb-3 size-7 text-muted" aria-hidden />
          <p className="text-sm font-medium">Drag your resume here</p>
          <p className="mt-1 text-xs text-muted">PDF or DOCX, up to 5 MB. Stored privately; it only becomes public if you attach it to a published portfolio.</p>
          <button type="button" onClick={() => input.current?.click()} className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm hover:bg-surface2">
            <FileText className="size-4" /> Browse files
          </button>
        </div>
      )}
      <input ref={input} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" aria-label="Upload resume" onChange={(e) => { void handle(e.target.files?.[0]); e.target.value = ""; }} />
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
