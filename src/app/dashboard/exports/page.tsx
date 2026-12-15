import { AlertCircle, Download, FileArchive } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { listExports } from "@/features/export/service";
import { formatDate } from "@/lib/client";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Export history" };

export default async function ExportsPage() {
  const user = await requireUser();
  const jobs = await listExports(user.id);
  return (
    <>
      <PageHeader title="Export history" description="Every ZIP is generated and validated before it's offered for download." />
      {jobs.length === 0 ? (
        <EmptyState icon={FileArchive} title="No exports yet" description="Open a portfolio in the editor and choose Download ZIP to export a standalone website." action={<Link href="/dashboard" className={buttonClass("secondary")}>Go to portfolios</Link>} />
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {jobs.map((j) => (
            <li key={j.id} className="flex flex-wrap items-center gap-3 p-4">
              {j.status === "succeeded" ? <FileArchive className="size-5 text-success" aria-hidden /> : <AlertCircle className="size-5 text-danger" aria-hidden />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{j.fileName ?? j.portfolioTitle}</p>
                <p className="text-xs text-muted">
                  {formatDate(j.createdAt)} · {j.portfolioTitle}
                  {j.sizeBytes ? ` · ${(j.sizeBytes / 1024).toFixed(0)} KB` : ""}
                </p>
                {j.errorMessage && <p className="mt-1 whitespace-pre-line text-xs text-danger">{j.errorMessage}</p>}
              </div>
              <Badge tone={j.status === "succeeded" ? "success" : j.status === "failed" ? "danger" : "neutral"}>{j.status === "succeeded" ? (j.verifiedBuild ? "Validated + build verified" : "Validated") : j.status}</Badge>
              {j.status === "succeeded" && (
                <a href={`/api/export/${j.id}/download`} className={buttonClass("secondary", "sm")}>
                  <Download className="size-4" /> Download
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
