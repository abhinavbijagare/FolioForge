import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:mt-3 [&_p]:text-muted [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6 [&_ul]:text-muted">
      <h1 className="font-display text-5xl">Privacy policy</h1>
      <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm !text-fg">
        Placeholder text prepared for legal review. It describes how the software behaves today and is not legal advice or a claim of regulatory compliance.
      </p>
      <h2>What we store</h2>
      <ul>
        <li>Your portfolio draft, profile photo, and design settings are stored in this browser&apos;s local storage. They are not uploaded to FolioForge servers.</li>
        <li>You can download a deployable Project ZIP or README. Project content is sent to the export endpoint only while creating the download and is not stored there.</li>
        <li>Clearing this site&apos;s browser data removes the locally saved draft. Keep a backup if you want to preserve it.</li>
      </ul>
      <h2>Third parties</h2>
      <ul>
        <li>Google Fonts may receive a request to serve the selected typefaces.</li>
        <li>When you import a GitHub profile, this browser requests its public profile and repository data directly from GitHub&apos;s API. FolioForge does not receive or store that request.</li>
        <li>LinkedIn CSV exports are parsed in this browser. LinkedIn profile URLs are saved only as portfolio links; FolioForge does not fetch or scrape LinkedIn profiles.</li>
      </ul>
      <h2>Retention and deletion</h2>
      <p>Your local draft remains in browser storage until you clear it or remove the site data through your browser settings.</p>
      <h2>Contact</h2>
      <p>The operator of this deployment should add a contact address and legal entity details here before launch.</p>
    </article>
  );
}
