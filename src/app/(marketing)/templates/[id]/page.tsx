import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/button-class";
import { PortfolioView } from "@/portfolio-kit/PortfolioView";
import { TEMPLATES, getTemplateMeta } from "@/features/templates/meta";
import { sampleContent } from "@/features/templates/sample";
import { TEMPLATE_DESIGNS } from "@/portfolio-kit/theme";
import { TEMPLATE_IDS, type TemplateId } from "@/portfolio-kit/types";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `${getTemplateMeta(id).name} template` };
}

export function generateStaticParams() {
  return TEMPLATES.map((t) => ({ id: t.id }));
}

export default async function TemplatePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(TEMPLATE_IDS as readonly string[]).includes(id)) notFound();
  const templateId = id as TemplateId;
  const meta = getTemplateMeta(templateId);
  return (
    <div>
      <div className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div>
            <h1 className="font-medium">{meta.name}</h1>
            <p className="text-sm text-muted">{meta.description} Sample content.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/#templates" className={buttonClass("secondary", "sm")}>
              All templates
            </Link>
            <Link href={`/builder?template=${templateId}`} className={buttonClass("primary", "sm")}>
              Use this template
            </Link>
          </div>
        </div>
      </div>
      <PortfolioView content={sampleContent(templateId)} design={TEMPLATE_DESIGNS[templateId]} templateId={templateId} />
    </div>
  );
}
