"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { buttonClass } from "@/components/ui/button-class";
import { Notice } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/client";
import { emptyProfile, type CandidateProfile, type PortfolioGoal } from "@/schemas/profile";
import type { TemplateId } from "@/portfolio-kit/types";
import { DesignStep, GoalStep, ReviewStep } from "./steps-review";
import { ImportStep, PersonalStep, type ImportState, type Personal } from "./steps-import";
import type { UploadedResume } from "@/components/dashboard/resume-uploader";

const STEPS = ["About you", "Import", "Goal", "Design", "Review", "Generate"];
const PHASES = ["Normalising your sources", "Drafting wording from your facts", "Checking claims against your data", "Building your portfolio"];

interface GenResult {
  id: string;
  templateId: string;
  mode: "ai" | "heuristic";
  warnings: string[];
  notes: string[];
}

export function OnboardingWizard({ initial, aiEnabled, preloadResumeId }: { initial: Personal; aiEnabled: boolean; preloadResumeId?: string }) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [personal, setPersonal] = useState<Personal>(initial);
  const [imports, setImports] = useState<ImportState>({ github: null, selectedRepos: [], linkedin: {}, linkedinFiles: [], resume: null });
  const [goal, setGoal] = useState<PortfolioGoal>("developer");
  const [template, setTemplate] = useState<TemplateId | "auto">("auto");
  const [profile, setProfile] = useState<CandidateProfile>(emptyProfile());
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [phase, setPhase] = useState(0);
  const [result, setResult] = useState<GenResult | null>(null);

  useEffect(() => {
    if (!preloadResumeId) return;
    api<UploadedResume>(`/api/resume/${preloadResumeId}`)
      .then((r) => setImports((s) => ({ ...s, resume: r })))
      .catch(() => undefined);
  }, [preloadResumeId]);

  useEffect(() => {
    if (!generating) return;
    const t = setInterval(() => setPhase((p) => Math.min(p + 1, PHASES.length - 1)), 2500);
    return () => clearInterval(t);
  }, [generating]);

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const analyze = async () => {
    setAnalyzing(true);
    setError("");
    try {
      const { profile: merged } = await api<{ profile: CandidateProfile }>("/api/portfolio/analyze", {
        method: "POST",
        body: {
          github: imports.github,
          selectedRepos: imports.selectedRepos,
          resume: imports.resume?.parsed ?? null,
          linkedin: imports.linkedin,
          manual: { ...personal, skills: [], experience: [], education: [], projects: [], certifications: [], achievements: [], phone: "" },
        },
      });
      setProfile(merged);
      go(4);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setAnalyzing(false);
    }
  };

  const generate = async () => {
    setGenerating(true);
    setPhase(0);
    setError("");
    try {
      setResult(await api<GenResult>("/api/portfolio/generate", { method: "POST", body: { profile, goal, templateId: template, linkedinUrl: personal.linkedin, resumeId: imports.resume?.id } }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setGenerating(false);
    }
  };

  const canNext = useMemo(() => (step === 0 ? personal.fullName.trim().length > 0 : true), [step, personal.fullName]);
  const next = () => (step === 3 ? void analyze() : go(step + 1));

  return (
    <div className="mx-auto max-w-3xl">
      <ol className="mb-8 flex items-center gap-1.5" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col gap-2" aria-current={i === step ? "step" : undefined}>
            <div className="h-1 overflow-hidden rounded-full bg-line">
              <motion.div className="h-full bg-accent" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
            </div>
            <span className={`hidden text-xs sm:block ${i === step ? "font-medium text-fg" : "text-muted"}`}>{s}</span>
          </li>
        ))}
      </ol>
      <p className="mb-1 text-xs font-medium text-muted sm:hidden">
        Step {step + 1} of {STEPS.length} · {STEPS[step]}
      </p>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }} transition={{ duration: 0.2 }}>
          {step === 0 && (
            <Block title="Tell us about you" desc="The basics for your hero section and contact details.">
              <PersonalStep value={personal} onChange={setPersonal} />
            </Block>
          )}
          {step === 1 && (
            <Block title="Import your information" desc="Connect any of these sources. Each one is optional and reviewable.">
              <ImportStep personal={personal} state={imports} onChange={setImports} />
            </Block>
          )}
          {step === 2 && (
            <Block title="What is this portfolio for?" desc="This shapes section order and the recommended template.">
              <GoalStep value={goal} onChange={setGoal} />
            </Block>
          )}
          {step === 3 && (
            <Block title="Choose a design direction" desc="Previews use sample content. You can change template later without losing anything.">
              <DesignStep value={template} onChange={setTemplate} />
            </Block>
          )}
          {step === 4 && (
            <Block title="Review your information" desc="This is the only data the generator is allowed to use.">
              <ReviewStep profile={profile} onChange={setProfile} />
            </Block>
          )}
          {step === 5 && (
            <Block title={result ? "Your portfolio is ready" : "Generate your portfolio"} desc={result ? "Review the notes below, then open the editor." : "We'll draft the wording and assemble your site."}>
              {result ? (
                <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-4">
                  <div className="flex items-center gap-3 rounded-xl border border-success/40 bg-success/5 p-5">
                    <CheckCircle2 className="size-8 text-success" aria-hidden />
                    <div>
                      <p className="font-medium">Portfolio created</p>
                      <p className="text-sm text-muted">{result.mode === "ai" ? "Wording drafted by AI from your facts and verified against them." : "Wording assembled directly from your facts (no AI model was used)."}</p>
                    </div>
                  </div>
                  {result.warnings.map((w) => (
                    <Notice key={w} tone="warn">{w}</Notice>
                  ))}
                  {result.notes.length > 0 && (
                    <Notice>
                      <p className="mb-1 font-medium">Suggestions to improve your portfolio</p>
                      <ul className="list-disc space-y-1 pl-5 text-muted">{result.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                    </Notice>
                  )}
                  <Link href={`/editor/${result.id}`} className={buttonClass("primary", "lg")}>
                    Open the editor <ArrowRight className="size-4" />
                  </Link>
                </motion.div>
              ) : generating ? (
                <div className="space-y-4 rounded-xl border border-line p-6" role="status" aria-live="polite">
                  <ul className="space-y-3">
                    {PHASES.map((p, i) => (
                      <li key={p} className={`flex items-center gap-3 text-sm ${i > phase ? "text-muted/60" : ""}`}>
                        {i < phase ? <CheckCircle2 className="size-4 text-success" /> : i === phase ? <Loader2 className="size-4 animate-spin text-accent" /> : <span className="size-4 rounded-full border border-line" />}
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="space-y-4">
                  <Notice>{aiEnabled ? "AI drafting is enabled. Output is validated and checked against your data; any unverifiable claim is rejected." : "No AI provider is configured on this server, so wording will be assembled directly from your facts. Everything else works the same."}</Notice>
                  <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line p-4 text-sm">
                    <div><dt className="text-muted">Name</dt><dd className="font-medium">{profile.fullName || "—"}</dd></div>
                    <div><dt className="text-muted">Template</dt><dd className="font-medium">{template === "auto" ? "Recommended for you" : template}</dd></div>
                    <div><dt className="text-muted">Projects included</dt><dd className="font-medium">{profile.projects.filter((p) => p.selected).length}</dd></div>
                    <div><dt className="text-muted">Skills</dt><dd className="font-medium">{profile.skills.length}</dd></div>
                  </dl>
                  {error && <Notice tone="error">{error}</Notice>}
                  <Button size="lg" onClick={generate} icon={<ArrowRight className="size-4" />}>
                    Generate portfolio
                  </Button>
                </div>
              )}
            </Block>
          )}
        </motion.div>
      </AnimatePresence>

      {step < 5 && error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
      {!result && !generating && (
        <div className="mt-8 flex items-center justify-between border-t border-line pt-5">
          <Button variant="ghost" onClick={() => go(step - 1)} disabled={step === 0} icon={<ArrowLeft className="size-4" />}>
            Back
          </Button>
          {step < 5 && (
            <Button onClick={next} loading={analyzing} disabled={!canNext}>
              {step === 3 ? "Analyse & review" : "Continue"} <ArrowRight className="size-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Block({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mb-6 mt-1 text-sm text-muted">{desc}</p>
      {children}
    </section>
  );
}
