import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { AccountSection, ProfileForm } from "@/components/dashboard/settings-forms";
import { PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [p] = await db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1);
  const [u] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, user.id)).limit(1);
  return (
    <>
      <PageHeader title="Settings" description="Your profile, account and data." />
      <div className="max-w-3xl space-y-6">
        <ProfileForm
          initial={{
            fullName: p?.fullName ?? "",
            professionalTitle: p?.professionalTitle ?? "",
            biography: p?.biography ?? "",
            location: p?.location ?? "",
            website: p?.website ?? "",
            githubUrl: p?.githubUrl ?? "",
            linkedinUrl: p?.linkedinUrl ?? "",
            avatarUrl: p?.avatarUrl ?? "",
          }}
        />
        <AccountSection email={user.email} verified={user.emailVerified} hasPassword={Boolean(u?.hash)} />
      </div>
    </>
  );
}
