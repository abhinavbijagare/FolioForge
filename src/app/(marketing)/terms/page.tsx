import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:mt-3 [&_p]:text-muted">
      <h1 className="font-display text-5xl">Terms of service</h1>
      <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm !text-fg">Placeholder text prepared for legal review. Replace with reviewed terms before accepting real users.</p>
      <h2>Your content</h2>
      <p>You own the content you provide and the portfolios you export. You are responsible for the accuracy of information you publish, including AI-assisted wording, which you must review before use.</p>
      <h2>Acceptable use</h2>
      <p>Do not upload malicious files, attempt to bypass limits, scrape third-party services through FolioForge, or publish content you have no right to share.</p>
      <h2>Third-party services</h2>
      <p>Imports rely on third-party APIs (such as GitHub) and are subject to their terms and rate limits. LinkedIn data is accepted only when you provide it yourself.</p>
      <h2>Availability and liability</h2>
      <p>The service is provided as is during early access. Liability terms must be completed by the operator with legal counsel.</p>
    </article>
  );
}
