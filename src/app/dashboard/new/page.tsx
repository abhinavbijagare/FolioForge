import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { OnboardingWizard } from "@/components/onboarding/wizard";
import { PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth/session";
import { getCapabilities } from "@/lib/env";

export const metadata: Metadata = { title: "New portfolio" };

export default async function NewPortfolioPage({ searchParams }: { searchParams: Promise<{ resume?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [p] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
  return (
    <>
      <PageHeader title="New portfolio" description="Six short steps from sources to a finished draft." />
      <OnboardingWizard
        aiEnabled={getCapabilities().ai}
        preloadResumeId={sp.resume && /^[0-9a-f-]{36}$/i.test(sp.resume) ? sp.resume : undefined}
        initial={{
          fullName: p?.fullName ?? user.fullName,
          title: p?.professionalTitle ?? "",
          bio: p?.biography ?? "",
          email: p?.email ?? user.email,
          location: p?.location ?? "",
          website: p?.website ?? "",
          github: p?.githubUrl ?? "",
          linkedin: p?.linkedinUrl ?? "",
          avatar: p?.avatarUrl ?? "",
        }}
      />
    </>
  );
}
