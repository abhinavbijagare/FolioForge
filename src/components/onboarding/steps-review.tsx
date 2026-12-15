"use client";

import { motion } from "framer-motion";
import { Check, Sparkles } from "lucide-react";
import { ScaledPreview } from "@/components/portfolio/scaled-preview";
import { ListEditor, type Entity } from "@/components/forms/entity-editor";
import { PROFILE_LISTS } from "@/components/forms/configs";
import { FieldInput } from "@/components/forms/entity-editor";
import { TextInput } from "@/components/ui/form";
import { Badge, Notice } from "@/components/ui/misc";
import { TEMPLATES } from "@/features/templates/meta";
import { sampleContent } from "@/features/templates/sample";
import { TEMPLATE_DESIGNS } from "@/portfolio-kit/theme";
import type { TemplateId } from "@/portfolio-kit/types";
import { PORTFOLIO_GOALS, type CandidateProfile, type PortfolioGoal } from "@/schemas/profile";

const GOAL_LABELS: Record<PortfolioGoal, { title: string; desc: string }> = {
  student: { title: "Student portfolio", desc: "Education, coursework projects and early experience." },
  developer: { title: "Software developer", desc: "Projects, stack and engineering experience." },
  freelancer: { title: "Freelancer", desc: "Services, proof of work and a clear way to hire you." },
  professional: { title: "Professional", desc: "A structured career history for experienced candidates." },
  "job-seeker": { title: "Job seeking", desc: "A focused, quiet page for recruiters and hiring managers." },
  creative: { title: "Creative", desc: "A bold, project-led showcase." },
};

export function GoalStep({ value, onChange }: { value: PortfolioGoal; onChange: (g: PortfolioGoal) => void }) {
  return (
    <div role="radiogroup" aria-label="Portfolio goal" className="grid gap-3 sm:grid-cols-2">
      {PORTFOLIO_GOALS.map((g) => {
        const active = value === g;
        return (
          <button key={g} type="button" role="radio" aria-checked={active} onClick={() => onChange(g)} className={`relative rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 ${active ? "border-accent bg-accent/5 shadow-card" : "border-line bg-surface"}`}>
            <span className="font-medium">{GOAL_LABELS[g].title}</span>
            <span className="mt-1 block text-sm text-muted">{GOAL_LABELS[g].desc}</span>
            {active && (
              <motion.span layoutId="goal-check" className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-accent text-accent-fg">
                <Check className="size-3" />
              </motion.span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function DesignStep({ value, onChange }: { value: TemplateId | "auto"; onChange: (t: TemplateId | "auto") => void }) {
  return (
    <div className="space-y-4">
      <button type="button" onClick={() => onChange("auto")} aria-pressed={value === "auto"} className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors ${value === "auto" ? "border-accent bg-accent/5" : "border-line bg-surface"}`}>
        <Sparkles className="size-5 text-accent" aria-hidden />
        <span>
          <span className="block font-medium">Recommend one for me</span>
          <span className="text-sm text-muted">We pick the template that best matches your goal. You can switch any time without losing content.</span>
        </span>
      </button>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t) => {
          const active = value === t.id;
          return (
            <motion.button key={t.id} type="button" whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }} onClick={() => onChange(t.id)} aria-pressed={active} className={`rounded-xl border p-2 text-left transition-colors ${active ? "border-accent ring-2 ring-accent/30" : "border-line bg-surface"}`}>
              <div className="overflow-hidden rounded-lg border border-line">
                <ScaledPreview content={sampleContent(t.id)} design={TEMPLATE_DESIGNS[t.id]} templateId={t.id} />
              </div>
              <div className="px-1.5 pb-1 pt-3">
                <p className="flex items-center justify-between text-sm font-medium">
                  {t.name}
                  {active && <Check className="size-4 text-accent" />}
                </p>
                <p className="text-xs text-muted">{t.tagline}</p>
                {t.portraitRecommended && <p className="mt-1 text-[11px] font-medium text-accent">Profile photo recommended</p>}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

const SOURCE_LABEL: Record<string, string> = { github: "GitHub", resume: "Resume", linkedin: "LinkedIn", manual: "Entered by you" };

function Source({ profile, field }: { profile: CandidateProfile; field: string }) {
  const s = profile.provenance[field];
  return s ? <Badge tone={s === "manual" ? "accent" : "neutral"}>{SOURCE_LABEL[s]}</Badge> : null;
}

export function ReviewStep({ profile, onChange }: { profile: CandidateProfile; onChange: (p: CandidateProfile) => void }) {
  const set = <K extends keyof CandidateProfile>(k: K, v: CandidateProfile[K]) => onChange({ ...profile, [k]: v });
  const scalars: [keyof CandidateProfile & string, string][] = [
    ["fullName", "Full name"],
    ["title", "Professional title"],
    ["email", "Email"],
    ["phone", "Phone"],
    ["location", "Location"],
    ["website", "Website"],
    ["github", "GitHub URL"],
    ["linkedin", "LinkedIn URL"],
  ];
  const lists = [
    ["experience", "Experience"],
    ["education", "Education"],
    ["projects", "Projects"],
    ["certifications", "Certifications"],
  ] as const;
  return (
    <div className="space-y-8">
      <Notice tone="info">Review everything below. Fields show where they came from. Nothing is added beyond what appears here — edit, remove or add before generating.</Notice>
      <section className="grid gap-3 sm:grid-cols-2">
        {scalars.map(([k, label]) => (
          <TextInput key={k} label={label} badge={<Source profile={profile} field={k} />} value={String(profile[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} />
        ))}
        <div className="sm:col-span-2">
          <FieldInput field={{ key: "bio", label: "Biography", type: "textarea", rows: 4 }} value={profile.bio} onChange={(v) => set("bio", String(v))} />
          <div className="mt-1"><Source profile={profile} field="bio" /></div>
        </div>
        <div className="sm:col-span-2">
          <FieldInput field={{ key: "skills", label: "Skills", type: "tags", hint: "Only list skills you can genuinely demonstrate. Separate with commas." }} value={profile.skills} onChange={(v) => set("skills", v as string[])} />
          <div className="mt-1"><Source profile={profile} field="skills" /></div>
        </div>
        <div className="sm:col-span-2">
          <FieldInput field={{ key: "achievements", label: "Achievements", type: "lines", hint: "One per line. Leave empty if you have none to list." }} value={profile.achievements} onChange={(v) => set("achievements", v as string[])} />
        </div>
      </section>
      {lists.map(([key, title]) => (
        <section key={key}>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            {title} <Source profile={profile} field={key} />
          </h3>
          <ListEditor
            items={profile[key] as unknown as Entity[]}
            onChange={(next) => set(key, next as never)}
            fields={PROFILE_LISTS[key].fields}
            blank={PROFILE_LISTS[key].blank}
            itemLabel={PROFILE_LISTS[key].label}
            addLabel={PROFILE_LISTS[key].add}
            empty={PROFILE_LISTS[key].empty}
          />
        </section>
      ))}
    </div>
  );
}
