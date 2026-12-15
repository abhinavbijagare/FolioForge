import { desc, eq } from "drizzle-orm";
import { ScrollText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { portfolios, readmes } from "@/db/schema";
import { ReadmeStudio } from "@/components/readme/readme-studio";
import { buttonClass } from "@/components/ui/button-class";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { getOwnedPortfolio } from "@/features/portfolio/repo";
import { defaultReadmeOptions, githubUsernameFromUrl, type ReadmeOptions } from "@/features/readme/generate";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "README generator" };

export default async function ReadmePage({ searchParams }: { searchParams: Promise<{ portfolio?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const list = await db.select({ id: portfolios.id, title: portfolios.title }).from(portfolios).where(eq(portfolios.userId, user.id)).orderBy(desc(portfolios.updatedAt));
  if (!list.length)
    return (
      <>
        <PageHeader title="README generator" description="Generate a GitHub profile README from your portfolio content." />
        <EmptyState icon={ScrollText} title="Create a portfolio first" description="The README is generated from your reviewed portfolio content, so there's nothing to write from yet." action={<Link href="/dashboard/new" className={buttonClass("primary")}>New portfolio</Link>} />
      </>
    );
  const selected = list.find((p) => p.id === sp.portfolio) ?? list[0];
  const portfolio = await getOwnedPortfolio(user.id, selected.id);
  const [saved] = await db.select().from(readmes).where(eq(readmes.portfolioId, selected.id)).limit(1);
  const ghUrl = portfolio.content.socials.find((s) => /github\.com/i.test(s.url))?.url ?? "";
  const defaults = defaultReadmeOptions(githubUsernameFromUrl(ghUrl));
  const options: ReadmeOptions = saved ? { ...defaults, ...(saved.optionsJson as Partial<ReadmeOptions>), sections: { ...defaults.sections, ...((saved.optionsJson as Partial<ReadmeOptions>).sections ?? {}) } } : defaults;
  return (
    <>
      <PageHeader title="README generator" description="Built only from your reviewed portfolio content — no fake stats, no invented claims." />
      <ReadmeStudio key={selected.id} portfolios={list} selectedId={selected.id} initialMarkdown={saved?.markdownContent ?? ""} initialReadmeId={saved?.id ?? null} initialOptions={options} />
    </>
  );
}
