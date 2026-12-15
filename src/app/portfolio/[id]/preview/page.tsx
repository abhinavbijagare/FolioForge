import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/button-class";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { getOwnedPortfolio } from "@/features/portfolio/repo";
import { PortfolioView } from "@/portfolio-kit/PortfolioView";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Owner-only full-screen preview of the last saved version. */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const p = await getOwnedPortfolio(user.id, id).catch((e) => {
    if (e instanceof ApiError) notFound();
    throw e;
  });
  return (
    <>
      <div className="fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface/95 px-2 py-1.5 text-sm shadow-card backdrop-blur">
        <span className="px-2 text-muted">Preview · saved version</span>
        <Link href={`/editor/${p.id}`} className={buttonClass("primary", "sm")}>
          Back to editor
        </Link>
      </div>
      <PortfolioView
        content={p.content.resumeId && p.content.resumeDownloadEnabled ? { ...p.content, resumeDownloadUrl: `/api/resume/${p.content.resumeId}/download` } : p.content}
        design={p.design}
        templateId={p.templateId}
      />
    </>
  );
}
