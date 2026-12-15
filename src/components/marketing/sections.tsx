import { ArrowRight, Briefcase, Check, Download, FileText, GitBranch, Layers, Palette, PenLine, ShieldCheck, Sparkles, Upload } from "lucide-react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Reveal } from "@/components/ui/brand";
import { buttonClass } from "@/components/ui/button-class";
import { defaultReadmeOptions, generateReadme } from "@/features/readme/generate";
import { sampleContent } from "@/features/templates/sample";

function Heading({ kicker, title, children }: { kicker: string; title: string; children?: string }) {
  return (
    <Reveal className="mx-auto mb-12 max-w-2xl text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{kicker}</p>
      <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{title}</h2>
      {children && <p className="mt-4 text-muted">{children}</p>}
    </Reveal>
  );
}

const Section = ({ id, children, tone }: { id?: string; children: React.ReactNode; tone?: "alt" }) => (
  <section id={id} className={`scroll-mt-16 px-5 py-20 sm:py-28 ${tone === "alt" ? "border-y border-line bg-surface2/50" : ""}`}>
    <div className="mx-auto max-w-6xl">{children}</div>
  </section>
);

export function HowItWorks() {
  const steps = [
    ["Choose a template", "Pick from eleven designs and switch styles any time."],
    ["Add your details", "Write your introduction, skills and project highlights."],
    ["Make it yours", "Upload a profile photo, choose typography and adjust the accent colour."],
    ["Preview & export", "Your draft saves in this browser. Download a ready-to-run project ZIP or README, or print to PDF."],
  ];
  return (
    <Section id="how">
      <Heading kicker="How it works" title="From a blank page to a portfolio in four steps" />
      <ol className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
        {steps.map(([t, d], i) => (
          <li key={t} className="bg-surface p-6">
            <span className="font-display text-4xl text-accent">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-4 font-medium">{t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Features() {
  const items = [
    { icon: Layers, t: "Eleven polished templates", d: "Choose a layout for your experience and audience, then switch without losing a word." },
    { icon: PenLine, t: "Live portfolio preview", d: "Edit your profile, introduction, skills and projects while seeing the design update." },
    { icon: GitBranch, t: "GitHub project import", d: "Find your notable public repositories, review profile details and choose which projects to feature." },
    { icon: Briefcase, t: "LinkedIn CSV import", d: "Upload official LinkedIn data exports and choose which profile details, roles and skills to include." },
    { icon: Upload, t: "Profile photo upload", d: "Add a portrait to templates where a profile image helps the layout shine." },
    { icon: FileText, t: "README download", d: "Generate a profile README from your portfolio and save it as a Markdown file." },
    { icon: ShieldCheck, t: "Private local drafts", d: "No sign-in or database is needed. Drafts stay in this browser until you clear its site data." },
    { icon: Download, t: "Portable projects", d: "Download a ready-to-run project ZIP or print the preview to save a PDF." },
  ];
  return (
    <Section id="features" tone="alt">
      <Heading kicker="Free to use" title="Everything you need to shape a polished portfolio">
        Every template, local draft, README and backup feature is available at no cost.
      </Heading>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((f, i) => (
          <Reveal key={f.t} delay={i * 0.05}>
            <div className="h-full rounded-2xl border border-line bg-surface p-6 transition-shadow hover:shadow-card">
              <f.icon className="size-5 text-accent" aria-hidden />
              <h3 className="mt-4 font-medium">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.d}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function ReadmeShowcase() {
  const md = generateReadme(sampleContent("developer-pro"), { ...defaultReadmeOptions(), sections: { ...defaultReadmeOptions().sections, experience: false } }).replace(/<!-- [^>]+ -->\n?/g, "");
  return (
    <Section id="readme" tone="alt">
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">GitHub README generator</p>
          <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">A profile README that says only what&apos;s true</h2>
          <p className="mt-4 text-muted">Create a GitHub profile README from the details in your portfolio, then download the Markdown file and personalize it before sharing.</p>
          <ul className="mt-6 space-y-2.5 text-sm">
            {["Portfolio details formatted as Markdown", "Download as a README.md file", "No fake contribution stats or invented claims"].map((x) => (
              <li key={x} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {x}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="grid overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-2">
            <pre className="max-h-[360px] overflow-auto border-b border-line p-4 font-mono text-[11.5px] leading-relaxed text-muted sm:border-b-0 sm:border-r" aria-label="Markdown source">
              {md}
            </pre>
            <div className="prose-md max-h-[360px] overflow-auto p-4 text-sm" aria-label="Rendered preview">
              <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
                {md}
              </ReactMarkdown>
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

export function ResumeAndCustomize() {
  return (
    <Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal>
          <div className="h-full rounded-2xl border border-line bg-surface p-8">
            <ShieldCheck className="size-5 text-accent" aria-hidden />
            <h3 className="mt-4 font-display text-3xl">Your work stays on your device</h3>
            <ul className="mt-5 space-y-3 text-sm text-muted">
              <li>No account, sign-in or database is required to start.</li>
              <li>Your portfolio draft is stored in this browser&apos;s local storage.</li>
              <li>Download a Project ZIP to move your draft to another device or deploy it.</li>
              <li>Clear this site&apos;s browser data to remove the locally saved draft.</li>
            </ul>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="h-full rounded-2xl border border-line bg-surface p-8">
            <Palette className="size-5 text-accent" aria-hidden />
            <h3 className="mt-4 font-display text-3xl">Design every detail</h3>
            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-muted">
              {["Eleven distinct templates", "Profile photo upload", "Colour and typography", "Project highlights", "Responsive live preview", "README download", "Project ZIP export", "Print-ready layout"].map((x) => (
                <span key={x} className="flex gap-2">
                  <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
                  {x}
                </span>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

export function Faq() {
  const items = [
    ["Do I need an account?", "No. Click Get started and build directly in your browser."],
    ["Where is my draft saved?", "Your draft is saved in this browser on this device. It is not uploaded to a server."],
    ["Can I move my draft to another device?", "Download the portfolio Project ZIP, then use Import in the builder on the other device."],
    ["Can I import GitHub and LinkedIn data?", "Yes. GitHub public repositories and profile details can be imported directly. For LinkedIn, upload CSV files from its official data export; a profile URL alone cannot be used to fetch profile details."],
    ["Can I publish my portfolio online?", "Yes. The downloaded Project ZIP is a complete Vite + React website. Deploy the build folder or import the project into a static hosting provider."],
    ["Does it cost anything to use?", "No. Every template, local draft, README and backup feature is free."],
    ["Can I download a README?", "Yes. Use the README button in the builder to download a Markdown file."],
  ];
  return (
    <Section id="faq" tone="alt">
      <Heading kicker="FAQ" title="Questions, answered plainly" />
      <div className="mx-auto max-w-3xl divide-y divide-line rounded-2xl border border-line bg-surface">
        {items.map(([q, a]) => (
          <details key={q} className="group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
              {q}
              <span className="text-muted transition-transform group-open:rotate-45" aria-hidden>
                +
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}

export function FinalCta() {
  return (
    <section className="px-5 py-24 text-center">
      <Reveal>
        <h2 className="mx-auto max-w-2xl font-display text-4xl leading-tight sm:text-6xl">Ready to show your work properly?</h2>
        <p className="mx-auto mt-4 max-w-md text-muted">Start building right away. No sign-in or database setup.</p>
        <Link href="/builder" className={buttonClass("primary", "lg", "mt-8")}>
          Get started <ArrowRight className="size-4" />
        </Link>
      </Reveal>
    </section>
  );
}
