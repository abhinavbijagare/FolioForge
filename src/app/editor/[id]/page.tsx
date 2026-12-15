import type { Metadata } from "next";
import { and, eq, isNotNull } from "drizzle-orm";
import { notFound } from "next/navigation";
import { EditorShell } from "@/components/editor/editor-shell";
import { db } from "@/db";
import { resumes } from "@/db/schema";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { getOwnedPortfolio } from "@/features/portfolio/repo";

export const metadata: Metadata = { title: "Editor" };
export const dynamic = "force-dynamic";

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const portfolio = await getOwnedPortfolio(user.id, id).catch((e) => {
    if (e instanceof ApiError) notFound();
    throw e;
  });
  const availableResumes = await db
    .select({ id: resumes.id, fileName: resumes.fileName })
    .from(resumes)
    .where(and(eq(resumes.userId, user.id), isNotNull(resumes.fileData)));
  return (
    <EditorShell
      id={portfolio.id}
      slug={portfolio.slug}
      initialStatus={portfolio.status}
      availableResumes={availableResumes}
      initial={{ title: portfolio.title, templateId: portfolio.templateId, content: portfolio.content, design: portfolio.design }}
    />
  );
}
