import type { Metadata } from "next";
import { TemplateGallery } from "@/components/dashboard/template-gallery";
import { PageHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Templates" };

export default async function TemplatesPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Templates" description="Start a blank portfolio from any template, or use New portfolio to import your data first. Previews use sample content." />
      <TemplateGallery name={user.fullName} />
    </>
  );
}
