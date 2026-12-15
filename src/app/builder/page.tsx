import type { Metadata } from "next";
import { LocalBuilder } from "@/components/guest/local-builder";
import { TEMPLATE_IDS, type TemplateId } from "@/portfolio-kit/types";

export const metadata: Metadata = { title: "Portfolio builder" };

export default async function BuilderPage({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const requested = (await searchParams).template ?? "";
  const initialTemplate = (TEMPLATE_IDS as readonly string[]).includes(requested) ? requested as TemplateId : "developer-pro";
  return <LocalBuilder initialTemplate={initialTemplate} />;
}
