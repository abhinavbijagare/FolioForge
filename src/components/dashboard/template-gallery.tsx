"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ScaledPreview } from "@/components/portfolio/scaled-preview";
import { Button } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-class";
import { useToast } from "@/components/ui/toast";
import { TEMPLATES } from "@/features/templates/meta";
import { sampleContent } from "@/features/templates/sample";
import { api, errorMessage } from "@/lib/client";
import { TEMPLATE_DESIGNS } from "@/portfolio-kit/theme";
import type { TemplateId } from "@/portfolio-kit/types";

export function TemplateGallery({ name }: { name: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<TemplateId | null>(null);
  const create = async (templateId: TemplateId) => {
    setBusy(templateId);
    try {
      const { id } = await api<{ id: string }>("/api/portfolio", { method: "POST", body: { title: name ? `${name}'s portfolio` : "My portfolio", templateId } });
      router.push(`/editor/${id}`);
    } catch (e) {
      toast(errorMessage(e), "error");
      setBusy(null);
    }
  };
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {TEMPLATES.map((t, i) => (
        <motion.article key={t.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }} className="rounded-2xl border border-line bg-surface p-3">
          <div className="overflow-hidden rounded-xl border border-line">
            <ScaledPreview content={sampleContent(t.id)} design={TEMPLATE_DESIGNS[t.id]} templateId={t.id} />
          </div>
          <div className="px-1.5 pb-1 pt-4">
            <h3 className="font-medium">{t.name}</h3>
            <p className="mt-1 text-sm text-muted">{t.description}</p>
            <div className="mt-4 flex gap-2">
              <Button size="sm" loading={busy === t.id} disabled={busy !== null} onClick={() => create(t.id)}>
                Use this template
              </Button>
              <Link href={`/templates/${t.id}`} target="_blank" className={buttonClass("secondary", "sm")}>
                Live preview
              </Link>
            </div>
          </div>
        </motion.article>
      ))}
    </div>
  );
}
