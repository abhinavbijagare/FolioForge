import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db";
import { resumes } from "@/db/schema";
import { ResumesManager } from "@/components/dashboard/resumes-manager";
import { PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth/session";
import type { CandidateProfile } from "@/schemas/profile";

export const metadata: Metadata = { title: "Resumes" };

export default async function ResumesPage() {
  const user = await requireUser();
  const rows = await db
    .select({
      id: resumes.id,
      fileName: resumes.fileName,
      parseMode: resumes.parseMode,
      createdAt: resumes.createdAt,
      parsedContentJson: resumes.parsedContentJson,
    })
    .from(resumes)
    .where(eq(resumes.userId, user.id))
    .orderBy(desc(resumes.createdAt));
  return (
    <>
      <PageHeader title="Resumes" description="Manage, download, or delete your uploaded resume files and extracted data." />
      <ResumesManager
        initial={rows.map((r) => {
          const parsed = r.parsedContentJson as Partial<CandidateProfile>;
          return { id: r.id, fileName: r.fileName, parseMode: r.parseMode, createdAt: r.createdAt.toISOString(), roles: parsed.experience?.length ?? 0, skills: parsed.skills?.length ?? 0 };
        })}
      />
    </>
  );
}
