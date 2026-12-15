"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ScaledPreview } from "@/components/portfolio/scaled-preview";
import { TEMPLATES } from "@/features/templates/meta";
import { sampleContent } from "@/features/templates/sample";
import { TEMPLATE_DESIGNS } from "@/portfolio-kit/theme";
import type { PortfolioGoal } from "@/schemas/profile";

type Filter = "all" | PortfolioGoal;

const filters: { label: string; value: Filter }[] = [
  { label: "All styles", value: "all" },
  { label: "Developers", value: "developer" },
  { label: "Professionals", value: "professional" },
  { label: "Creative", value: "creative" },
  { label: "Freelance", value: "freelancer" },
  { label: "Students", value: "student" },
  { label: "Job seekers", value: "job-seeker" },
];

export function TemplateGallery() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const visibleTemplates = TEMPLATES.filter((template) => {
    const matchesGoal = filter === "all" || template.goals.includes(filter);
    const matchesQuery =
      !search ||
      [template.name, template.tagline, template.description, template.bestFor].some((value) => value.toLowerCase().includes(search));
    return matchesGoal && matchesQuery;
  });

  return (
    <section id="templates" className="scroll-mt-16 px-5 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Eleven distinct looks</p>
          <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Find a style that feels like you</h2>
          <p className="mt-4 text-muted">Search by style or role, filter the collection, then open a live preview and choose a look for your portfolio.</p>
        </div>

        <div className="mx-auto mb-8 max-w-4xl space-y-4">
          <label className="relative mx-auto block max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search styles, roles, or keywords"
              aria-label="Search portfolio templates"
              className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-10 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear template search"
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted hover:bg-surface2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            )}
          </label>
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Filter templates by role">
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
                className={`rounded-full border px-3.5 py-2 text-sm transition-colors ${filter === item.value ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-muted hover:border-accent/50 hover:text-fg"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="text-center text-xs text-muted" aria-live="polite">
            Showing {visibleTemplates.length} of {TEMPLATES.length} templates
          </p>
        </div>

        {visibleTemplates.length ? (
          <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {visibleTemplates.map((template) => (
                <motion.article
                  key={template.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.22 }}
                  className="group rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-accent/40 hover:shadow-card"
                >
                  <div aria-hidden="true" className="overflow-hidden rounded-xl border border-line">
                    <ScaledPreview content={sampleContent(template.id)} design={TEMPLATE_DESIGNS[template.id]} templateId={template.id} aspect={0.58} />
                  </div>
                  <div className="px-2 pb-2 pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">{template.tagline}</p>
                        <h3 className="mt-1 font-display text-2xl">{template.name}</h3>
                      </div>
                      <Link
                        href={`/templates/${template.id}`}
                        aria-label={`Preview ${template.name}`}
                        className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted transition-all group-hover:border-accent group-hover:bg-accent group-hover:text-accent-fg"
                      >
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{template.description}</p>
                    <p className="mt-3 text-xs font-medium text-fg/75">Best for: {template.bestFor}</p>
                    {template.portraitRecommended && <p className="mt-2 text-xs text-accent">Profile photo recommended</p>}
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
            <h3 className="font-display text-2xl">No matching templates</h3>
            <p className="mt-2 text-sm text-muted">Try another search or clear the current filters to see every style.</p>
            <button type="button" onClick={() => { setFilter("all"); setQuery(""); }} className="mt-5 rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-surface2">
              Clear filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
