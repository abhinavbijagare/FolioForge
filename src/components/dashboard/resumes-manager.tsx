"use client";

import { Download, FileText, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { Badge, EmptyState } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage, formatDate } from "@/lib/client";
import { ResumeUploader, type UploadedResume } from "./resume-uploader";

export interface ResumeRow {
  id: string;
  fileName: string;
  parseMode: string;
  createdAt: string;
  roles: number;
  skills: number;
}

export function ResumesManager({ initial }: { initial: ResumeRow[] }) {
  const { toast } = useToast();
  const [rows, setRows] = useState(initial);
  const [deleting, setDeleting] = useState<ResumeRow | null>(null);
  const [busy, setBusy] = useState(false);

  const onUploaded = (r: UploadedResume | null) => {
    if (!r) return;
    setRows((x) => [{ id: r.id, fileName: r.fileName, parseMode: r.mode, createdAt: new Date().toISOString(), roles: r.parsed.experience?.length ?? 0, skills: r.parsed.skills?.length ?? 0 }, ...x]);
    toast("Resume parsed and saved. Use it in a new portfolio below.", "success");
  };
  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/api/resume/${deleting.id}`, { method: "DELETE" });
      setRows((x) => x.filter((r) => r.id !== deleting.id));
      toast("Resume file and data deleted.", "success");
      setDeleting(null);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="mb-1 font-medium">Upload a resume</h2>
        <p className="mb-4 text-sm text-muted">Your original file and extracted fields are stored privately. Attach it and enable downloads in the portfolio editor to offer a public download, or download/delete it here.</p>
        <ResumeUploader key={rows.length} value={null} onChange={onUploaded} />
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={FileText} title="No stored resume data" description="Upload a PDF or DOCX resume to extract your experience, education and skills." />
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-4">
              <FileText className="size-5 shrink-0 text-muted" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{r.fileName}</p>
                <p className="text-xs text-muted">
                  {formatDate(r.createdAt)} · {r.roles} roles · {r.skills} skills <Badge>{r.parseMode === "ai" ? "AI parsed" : "Rule-based parse"}</Badge>
                </p>
              </div>
              <Link href={`/dashboard/new?resume=${r.id}`} className={buttonClass("secondary", "sm")}>
                Use in new portfolio
              </Link>
              <Link href={`/api/resume/${r.id}/download`} className={buttonClass("secondary", "sm")} aria-label={`Download ${r.fileName}`}>
                <Download className="size-4" /> Download
              </Link>
              <button onClick={() => setDeleting(r)} aria-label={`Delete ${r.fileName}`} className="grid size-8 place-items-center rounded-md text-muted hover:bg-surface2 hover:text-danger">
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Delete this resume?" description="The original file and extracted fields will be permanently deleted. Any published portfolio using it will no longer offer a resume download." loading={busy} onConfirm={remove} />
    </div>
  );
}
