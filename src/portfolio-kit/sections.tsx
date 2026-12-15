import { useState, type ReactNode } from "react";
import type { PortfolioContent, PortfolioDesign, SectionConfig } from "./types";
import { hostLabel, initials, paragraphs, renderableSections, safeImage, safeResumeUrl, safeUrl } from "./utils";

export interface LayoutProps {
  content: PortfolioContent;
  design: PortfolioDesign;
}

export function Avatar({ content, design, className = "" }: LayoutProps & { className?: string }) {
  if (design.imageStyle === "hidden") return null;
  const src = safeImage(content.personal.avatar);
  return (
    <div className={`pf-avatar ${className}`} aria-hidden={src ? undefined : true}>
      {src ? <img src={src} alt={content.personal.fullName ? `Portrait of ${content.personal.fullName}` : "Profile photo"} /> : <span>{initials(content.personal.fullName)}</span>}
    </div>
  );
}

export function Tags({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <ul className="pf-tags">
      {items.map((t, i) => (
        <li key={`${t}-${i}`}>{t}</li>
      ))}
    </ul>
  );
}

function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  const safe = safeUrl(href);
  if (!safe) return null;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer nofollow" className="pf-link">
      {children}
    </a>
  );
}

export function Button({ href, label, variant = "primary" }: { href: string; label: string; variant?: "primary" | "ghost" }) {
  const safe = safeUrl(href);
  if (!label || !safe) return null;
  const external = !safe.startsWith("#") && !safe.startsWith("mailto:") && !safe.startsWith("tel:");
  return (
    <a className={`pf-btn pf-btn--${variant}`} href={safe} {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
      {label}
    </a>
  );
}

export function SocialLinks({ content }: { content: PortfolioContent }) {
  const links = content.socials.filter((s) => safeUrl(s.url));
  if (!links.length) return null;
  return (
    <ul className="pf-socials">
      {links.map((s) => (
        <li key={s.id}>
          <ExtLink href={s.url}>{s.label || hostLabel(s.url)}</ExtLink>
        </li>
      ))}
    </ul>
  );
}

export function Nav({ content, design }: LayoutProps) {
  const [open, setOpen] = useState(false);
  if (design.navStyle === "hidden") return null;
  const sections = renderableSections(content).filter((s) => s.type !== "custom" || true);
  return (
    <nav className="pf-nav" aria-label="Primary">
      <div className="pf-container pf-nav__inner">
        <a className="pf-nav__brand" href="#pf-top">
          {content.personal.fullName || "Portfolio"}
        </a>
        <button type="button" className="pf-nav__toggle" aria-expanded={open} aria-label="Toggle navigation" onClick={() => setOpen((v) => !v)}>
          <span />
          <span />
        </button>
        <ul className="pf-nav__links" data-open={open}>
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#pf-${s.id}`} onClick={() => setOpen(false)}>
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

export function Footer({ content }: { content: PortfolioContent }) {
  return (
    <footer className="pf-footer">
      <div className="pf-container pf-footer__inner">
        <span>
          © {new Date().getFullYear()} {content.personal.fullName}
        </span>
        <SocialLinks content={content} />
      </div>
    </footer>
  );
}

function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <div className={className}>
      {paragraphs(text).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

function dateRange(start: string, end: string): string {
  return [start, end].filter(Boolean).join(" — ");
}

export function SectionBody({ section, content }: { section: SectionConfig; content: PortfolioContent }) {
  const c = content;
  switch (section.type) {
    case "about":
      return <Paragraphs text={c.about.body} className="pf-about" />;
    case "skills":
      return (
        <div className="pf-skills">
          {c.skills
            .filter((g) => g.items.length)
            .map((g) => (
              <div className="pf-skillgroup" key={g.id}>
                {g.name && <h3>{g.name}</h3>}
                <Tags items={g.items} />
              </div>
            ))}
        </div>
      );
    case "experience":
      return (
        <ol className="pf-timeline">
          {c.experience.map((e) => (
            <li key={e.id}>
              <div className="pf-meta">
                <span>{dateRange(e.start, e.end)}</span>
                {e.location && <span>{e.location}</span>}
              </div>
              <div className="pf-timeline__body">
                <h3>
                  {e.role}
                  {e.company && <span className="pf-at"> · {e.company}</span>}
                </h3>
                {e.summary && <p>{e.summary}</p>}
                {e.bullets.length > 0 && (
                  <ul>
                    {e.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      );
    case "education":
      return (
        <ol className="pf-timeline">
          {c.education.map((e) => (
            <li key={e.id}>
              <div className="pf-meta">
                <span>{dateRange(e.start, e.end)}</span>
              </div>
              <div className="pf-timeline__body">
                <h3>{e.school}</h3>
                {e.degree && <p className="pf-strong">{e.degree}</p>}
                {e.details && <p>{e.details}</p>}
              </div>
            </li>
          ))}
        </ol>
      );
    case "projects":
      return (
        <div className="pf-projects">
          {c.projects.map((p, i) => (
            <article className="pf-card pf-project" key={p.id}>
              <span className="pf-project__n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{p.name}</h3>
              {p.description && <p>{p.description}</p>}
              <Tags items={p.tags} />
              {(p.url || p.repo) && (
                <div className="pf-project__links">
                  <ExtLink href={p.url}>Live site ↗</ExtLink>
                  <ExtLink href={p.repo}>Source ↗</ExtLink>
                </div>
              )}
            </article>
          ))}
        </div>
      );
    case "certifications":
      return (
        <ul className="pf-list">
          {c.certifications.map((x) => (
            <li key={x.id} className="pf-card">
              <strong>{x.name}</strong>
              <span>{[x.issuer, x.date].filter(Boolean).join(" · ")}</span>
              <ExtLink href={x.url}>View credential ↗</ExtLink>
            </li>
          ))}
        </ul>
      );
    case "achievements":
      return (
        <ul className="pf-bullets">
          {c.achievements.map((a) => (
            <li key={a.id}>{a.text}</li>
          ))}
        </ul>
      );
    case "services":
      return (
        <div className="pf-services">
          {c.services.map((s, i) => (
            <article className="pf-card" key={s.id}>
              <span className="pf-project__n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
            </article>
          ))}
        </div>
      );
    case "testimonials":
      return (
        <div className="pf-testimonials">
          {c.testimonials.map((t) => (
            <figure className="pf-card" key={t.id}>
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                <strong>{t.author}</strong>
                {t.role && <span> · {t.role}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      );
    case "contact": {
      const email = c.personal.email;
      return (
        <div className="pf-contact">
          <Paragraphs text={c.contact.body} />
          {c.contact.availability && <p className="pf-pill">{c.contact.availability}</p>}
          <div className="pf-contact__actions">
            {email && <Button href={`mailto:${email}`} label={c.contact.ctaLabel || "Get in touch"} />}
            {c.personal.phone && <Button href={`tel:${c.personal.phone.replace(/\s+/g, "")}`} label={c.personal.phone} variant="ghost" />}
          </div>
          <SocialLinks content={c} />
        </div>
      );
    }
    case "custom":
      return <Paragraphs text={c.custom.find((x) => x.id === section.id)?.body ?? ""} className="pf-about" />;
  }
}

export function Sections({ content, exclude = [] }: { content: PortfolioContent; exclude?: string[] }) {
  const list = renderableSections(content).filter((s) => !exclude.includes(s.id));
  return (
    <>
      {list.map((s, i) => (
        <section key={s.id} id={`pf-${s.id}`} className={`pf-section pf-section--${s.type}`}>
          <div className="pf-container">
            <header className="pf-section__head">
              <span className="pf-section__index">{String(i + 1).padStart(2, "0")}</span>
              <h2>{s.title}</h2>
            </header>
            <SectionBody section={s} content={content} />
          </div>
        </section>
      ))}
    </>
  );
}

export function HeroCtas({ content }: { content: PortfolioContent }) {
  const h = content.hero;
  const resumeHref = content.resumeDownloadEnabled ? safeResumeUrl(content.resumeDownloadUrl) : "";
  return (
    <div className="pf-hero__ctas">
      <Button href={h.primaryHref} label={h.primaryLabel} />
      <Button href={h.secondaryHref} label={h.secondaryLabel} variant="ghost" />
      {resumeHref && (
        <a className="pf-btn pf-btn--ghost" href={resumeHref} download>
          Download resume
        </a>
      )}
    </div>
  );
}
