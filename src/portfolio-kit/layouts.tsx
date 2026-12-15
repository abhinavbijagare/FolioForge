import type { ReactNode } from "react";
import type { TemplateId } from "./types";
import { Avatar, Footer, HeroCtas, Nav, Sections, SocialLinks, Tags, type LayoutProps } from "./sections";
import { renderableSections, safeUrl } from "./utils";

function topSkills(c: LayoutProps["content"], n = 6): string[] {
  return c.skills.flatMap((g) => g.items).slice(0, n);
}

function DeveloperPro({ content, design }: LayoutProps) {
  const p = content.personal;
  const rows: [string, string][] = (
    [
      ["name", p.fullName],
      ["role", p.title],
      ["location", p.location],
      ["stack", topSkills(content, 5).join(", ")],
    ] as [string, string][]
  ).filter(([, v]) => v);
  return (
    <>
      <Nav content={content} design={design} />
      <header className="pf-hero" id="pf-top">
        <div className="pf-container pf-hero__inner">
          <div className="pf-hero__copy">
            {content.hero.eyebrow && <p className="pf-eyebrow">{content.hero.eyebrow}</p>}
            <h1>{content.hero.headline}</h1>
            <p className="pf-lead">{content.hero.subheadline}</p>
            <HeroCtas content={content} />
          </div>
          <div className="pf-hero__aside">
            <div className="pf-terminal" role="img" aria-label="Profile summary">
              <div className="pf-terminal__bar">
                <i />
                <i />
                <i />
                <span>profile.json</span>
              </div>
              <pre>
                {"{\n"}
                {rows.map(([k, v], i) => (
                  <span key={k}>
                    {"  "}
                    <b>&quot;{k}&quot;</b>: <em>&quot;{v.replace(/"/g, "'")}&quot;</em>
                    {i < rows.length - 1 ? ",\n" : "\n"}
                  </span>
                ))}
                {"}"}
              </pre>
            </div>
            <Avatar content={content} design={design} className="pf-avatar--sm" />
          </div>
        </div>
      </header>
      <main>
        <Sections content={content} />
      </main>
      <Footer content={content} />
    </>
  );
}

function Minimal({ content, design }: LayoutProps) {
  return (
    <>
      <Nav content={content} design={design} />
      <header className="pf-hero" id="pf-top">
        <div className="pf-container pf-hero__inner">
          <Avatar content={content} design={design} />
          <p className="pf-eyebrow">{content.hero.eyebrow || content.personal.title}</p>
          <h1>{content.hero.headline}</h1>
          <p className="pf-lead">{content.hero.subheadline}</p>
          <HeroCtas content={content} />
        </div>
      </header>
      <main>
        <Sections content={content} />
      </main>
      <Footer content={content} />
    </>
  );
}

function Corporate({ content, design }: LayoutProps) {
  const p = content.personal;
  const nav = renderableSections(content);
  const contact: [string, string, string][] = (
    [
      ["Email", p.email, p.email ? `mailto:${p.email}` : ""],
      ["Phone", p.phone, p.phone ? `tel:${p.phone.replace(/\s+/g, "")}` : ""],
      ["Location", p.location, ""],
      ["Web", p.website, p.website],
    ] as [string, string, string][]
  ).filter(([, v]) => v);
  return (
    <div className="pf-split" id="pf-top">
      <aside className="pf-side">
        <Avatar content={content} design={design} />
        <h1 className="pf-side__name">{p.fullName}</h1>
        <p className="pf-side__title">{p.title}</p>
        <dl className="pf-side__contact">
          {contact.map(([k, v, href]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{safeUrl(href) ? <a href={safeUrl(href)}>{v}</a> : v}</dd>
            </div>
          ))}
        </dl>
        {design.navStyle !== "hidden" && (
          <nav aria-label="Primary" className="pf-side__nav">
            {nav.map((s) => (
              <a key={s.id} href={`#pf-${s.id}`}>
                {s.title}
              </a>
            ))}
          </nav>
        )}
      </aside>
      <div className="pf-main">
        <header className="pf-hero">
          <div className="pf-container">
            {content.hero.eyebrow && <p className="pf-eyebrow">{content.hero.eyebrow}</p>}
            <h2 className="pf-hero__headline">{content.hero.headline}</h2>
            <p className="pf-lead">{content.hero.subheadline}</p>
            <HeroCtas content={content} />
          </div>
        </header>
        <main>
          <Sections content={content} />
        </main>
        <Footer content={content} />
      </div>
    </div>
  );
}

function Executive(props: LayoutProps) {
  return <Corporate {...props} />;
}

function Editorial(props: LayoutProps) {
  return <Minimal {...props} />;
}

function Bento({ content, design }: LayoutProps) {
  const skills = topSkills(content, 8);
  const projects = content.projects.slice(0, 2);
  return (
    <>
      <Nav content={content} design={design} />
      <header className="pf-hero" id="pf-top">
        <div className="pf-container pf-bento-grid">
          <div className="pf-card pf-bento-card pf-bento-intro">
            {content.hero.eyebrow && <p className="pf-eyebrow">{content.hero.eyebrow}</p>}
            <h1>{content.hero.headline}</h1>
            <p className="pf-lead">{content.hero.subheadline}</p>
            <HeroCtas content={content} />
          </div>
          <div className="pf-card pf-bento-card pf-bento-profile">
            <Avatar content={content} design={design} />
            <div>
              <p className="pf-bento-label">PROFILE</p>
              <h2>{content.personal.fullName || "Your name"}</h2>
              <p>{content.personal.title}</p>
            </div>
          </div>
          <div className="pf-card pf-bento-card pf-bento-projects">
            <p className="pf-bento-label">SELECTED WORK</p>
            {projects.length ? projects.map((project) => (
              <article key={project.id}>
                <h3>{project.name}</h3>
                <p>{project.description}</p>
              </article>
            )) : <p>Add selected projects to show your work here.</p>}
          </div>
          <div className="pf-card pf-bento-card pf-bento-skills">
            <p className="pf-bento-label">CURRENT TOOLKIT</p>
            <Tags items={skills} />
          </div>
        </div>
      </header>
      <main>
        <Sections content={content} />
      </main>
      <Footer content={content} />
    </>
  );
}

function Studio({ content, design }: LayoutProps) {
  const skills = topSkills(content, 10);
  return (
    <>
      <Nav content={content} design={design} />
      <header className="pf-hero pf-studio-hero" id="pf-top">
        <div className="pf-container">
          <p className="pf-studio-kicker">{content.hero.eyebrow || "Independent creative practice"}</p>
          <h1 className="pf-studio-title">{content.hero.headline}</h1>
          <div className="pf-studio-intro">
            <p className="pf-lead">{content.hero.subheadline}</p>
            <Avatar content={content} design={design} />
          </div>
          <HeroCtas content={content} />
          {skills.length > 0 && (
            <div className="pf-studio-ribbon" aria-hidden="true">
              <div className="pf-studio-ribbon__track">
                {[...skills, ...skills].map((skill, i) => <span key={`${skill}-${i}`}>{skill}</span>)}
              </div>
            </div>
          )}
        </div>
      </header>
      <main>
        <Sections content={content} />
      </main>
      <Footer content={content} />
    </>
  );
}

function Consultant({ content, design }: LayoutProps) {
  const skills = topSkills(content, 6);
  return (
    <>
      <Nav content={content} design={design} />
      <header className="pf-hero" id="pf-top">
        <div className="pf-container pf-consultant-grid">
          <div className="pf-consultant-copy">
            {content.hero.eyebrow && <p className="pf-eyebrow">{content.hero.eyebrow}</p>}
            <h1>{content.hero.headline}</h1>
            <p className="pf-lead">{content.hero.subheadline}</p>
            <HeroCtas content={content} />
          </div>
          <aside className="pf-card pf-consultant-card">
            <Avatar content={content} design={design} />
            <div>
              <p className="pf-consultant-label">A LITTLE ABOUT ME</p>
              <h2>{content.personal.fullName}</h2>
              <p>{content.personal.title}</p>
              {content.personal.location && <p className="pf-consultant-location">{content.personal.location}</p>}
            </div>
            {content.contact.availability && <p className="pf-pill">{content.contact.availability}</p>}
            <Tags items={skills} />
          </aside>
        </div>
      </header>
      <main>
        <Sections content={content} />
        <section className="pf-consultant-close">
          <div className="pf-container">
            <div>
              <p className="pf-eyebrow">LET&apos;S TALK</p>
              <h2>{content.contact.ctaLabel || "Have a project in mind?"}</h2>
              <p>{content.contact.body}</p>
            </div>
            <HeroCtas content={content} />
          </div>
        </section>
      </main>
      <Footer content={content} />
    </>
  );
}

function Creative({ content, design }: LayoutProps) {
  const skills = topSkills(content, 12);
  const words = content.hero.headline.split(" ");
  return (
    <>
      <Nav content={content} design={design} />
      <header className="pf-hero" id="pf-top">
        <div className="pf-container pf-hero__inner">
          {content.hero.eyebrow && <p className="pf-eyebrow">{content.hero.eyebrow}</p>}
          <h1 className="pf-mega">
            {words.map((w, i) => (
              <span key={i} className={i % 3 === 1 ? "pf-mega__alt" : undefined}>
                {w}{" "}
              </span>
            ))}
          </h1>
          <div className="pf-hero__row">
            <p className="pf-lead">{content.hero.subheadline}</p>
            <Avatar content={content} design={design} />
          </div>
          <HeroCtas content={content} />
        </div>
        {skills.length > 0 && (
          <div className="pf-marquee" aria-hidden="true">
            <div className="pf-marquee__track">
              {[...skills, ...skills].map((s, i) => (
                <span key={i}>{s}</span>
              ))}
            </div>
          </div>
        )}
      </header>
      <main>
        <Sections content={content} />
      </main>
      <Footer content={content} />
    </>
  );
}

function Student({ content, design }: LayoutProps) {
  const edu = content.education[0];
  return (
    <>
      <Nav content={content} design={design} />
      <header className="pf-hero" id="pf-top">
        <div className="pf-container pf-hero__inner">
          <div className="pf-hero__card">
            <Avatar content={content} design={design} />
            <div>
              {content.hero.eyebrow && <p className="pf-eyebrow">{content.hero.eyebrow}</p>}
              <h1>{content.hero.headline}</h1>
              <p className="pf-lead">{content.hero.subheadline}</p>
              {edu && (
                <p className="pf-pill">
                  {[edu.degree, edu.school].filter(Boolean).join(" · ")}
                </p>
              )}
              <HeroCtas content={content} />
            </div>
          </div>
        </div>
      </header>
      <main>
        <Sections content={content} />
      </main>
      <Footer content={content} />
    </>
  );
}

function Freelancer({ content, design }: LayoutProps) {
  const highlights: ReactNode = <Tags items={topSkills(content, 6)} />;
  return (
    <>
      <Nav content={content} design={design} />
      <header className="pf-hero" id="pf-top">
        <div className="pf-container pf-hero__inner">
          <div className="pf-hero__copy">
            {content.contact.availability && <p className="pf-pill">{content.contact.availability}</p>}
            <h1>{content.hero.headline}</h1>
            <p className="pf-lead">{content.hero.subheadline}</p>
            <HeroCtas content={content} />
            {highlights}
          </div>
          <Avatar content={content} design={design} />
        </div>
      </header>
      <main>
        <Sections content={content} />
        <section className="pf-cta-band">
          <div className="pf-container">
            <h2>{content.contact.ctaLabel ? "Have a project in mind?" : "Let’s work together"}</h2>
            {content.personal.email && (
              <a className="pf-btn pf-btn--inverse" href={`mailto:${content.personal.email}`}>
                {content.contact.ctaLabel || "Get in touch"}
              </a>
            )}
          </div>
        </section>
      </main>
      <Footer content={content} />
    </>
  );
}

export const LAYOUTS: Record<TemplateId, (p: LayoutProps) => ReactNode> = {
  "developer-pro": DeveloperPro,
  minimal: Minimal,
  corporate: Corporate,
  executive: Executive,
  editorial: Editorial,
  bento: Bento,
  studio: Studio,
  consultant: Consultant,
  creative: Creative,
  student: Student,
  freelancer: Freelancer,
};

export { SocialLinks };
