import { and, eq, isNotNull } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { portfolios, resumes } from "@/db/schema";
import { toRecord } from "@/features/portfolio/repo";
import { PortfolioView } from "@/portfolio-kit/PortfolioView";
import { googleFontsHref } from "@/portfolio-kit/theme";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const [row] = await db.select().from(portfolios).where(and(eq(portfolios.slug, slug), eq(portfolios.status, "published"))).limit(1);
  return row ? toRecord(row) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return { title: "Not found" };
  return { title: [p.content.personal.fullName, p.content.personal.title].filter(Boolean).join(" — ") || p.title, description: p.content.hero.subheadline.slice(0, 155) };
}

/** Public, read-only page for portfolios the owner chose to publish. */
export default async function PublishedPortfolio({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const [resume] = p.content.resumeId && p.content.resumeDownloadEnabled
    ? await db
        .select({ id: resumes.id })
        .from(resumes)
        .where(and(eq(resumes.id, p.content.resumeId), eq(resumes.userId, p.userId), isNotNull(resumes.fileData)))
        .limit(1)
    : [];
  const content = resume ? { ...p.content, resumeDownloadUrl: `/p/${p.slug}/resume` } : p.content;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href={googleFontsHref(p.design)} />
      <PortfolioView content={content} design={p.design} templateId={p.templateId} />
    </>
  );
}
