"use client";

import { Briefcase, GitBranch, Star, Upload } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { fetchGithubImport } from "@/features/github/client";
import { parseGithubUsername, parseLinkedInUrl } from "@/features/github/url";
import { GithubError, type GithubImport } from "@/features/github/types";
import type { GithubField, GithubSelection, LinkedInScalarField, LinkedInSelection } from "@/features/imports/apply";
import { combinePartials, parseLinkedInExportCsv } from "@/features/linkedin/export";
import type { CandidateProfile } from "@/schemas/profile";

interface LinkedInPart {
  fileName: string;
  data: Partial<CandidateProfile>;
}

const LINKEDIN_FILE_LIMIT = 2 * 1024 * 1024;
const LINKEDIN_FIELDS: { key: LinkedInScalarField; label: string }[] = [
  { key: "fullName", label: "Full name" },
  { key: "title", label: "Headline" },
  { key: "bio", label: "About" },
  { key: "location", label: "Location" },
];

function toggleValue<T extends string>(value: T, values: T[], setValues: (next: T[]) => void) {
  setValues(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
}

export function SourceImport({
  initialGithubUrl,
  initialLinkedInUrl,
  onApplyGithub,
  onApplyLinkedIn,
}: {
  initialGithubUrl: string;
  initialLinkedInUrl: string;
  onApplyGithub: (selection: GithubSelection) => string;
  onApplyLinkedIn: (selection: LinkedInSelection) => string;
}) {
  const [githubUrlDraft, setGithubUrlDraft] = useState<string | null>(null);
  const githubUrl = githubUrlDraft ?? initialGithubUrl;
  const [github, setGithub] = useState<GithubImport | null>(null);
  const [githubFields, setGithubFields] = useState<GithubField[]>([]);
  const [selectedRepos, setSelectedRepos] = useState<string[]>([]);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubError, setGithubError] = useState("");
  const [githubMessage, setGithubMessage] = useState("");

  const [linkedInUrlDraft, setLinkedInUrlDraft] = useState<string | null>(null);
  const linkedInUrl = linkedInUrlDraft ?? initialLinkedInUrl;
  const [includeLinkedInUrlOverride, setIncludeLinkedInUrlOverride] = useState<boolean | null>(null);
  const includeLinkedInUrl = includeLinkedInUrlOverride ?? Boolean(parseLinkedInUrl(linkedInUrl));
  const [linkedInParts, setLinkedInParts] = useState<LinkedInPart[]>([]);
  const [linkedInFields, setLinkedInFields] = useState<LinkedInScalarField[]>([]);
  const [selectedExperience, setSelectedExperience] = useState<string[]>([]);
  const [selectedEducation, setSelectedEducation] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedCertifications, setSelectedCertifications] = useState<string[]>([]);
  const [linkedInLoading, setLinkedInLoading] = useState(false);
  const [linkedInError, setLinkedInError] = useState("");
  const [linkedInMessage, setLinkedInMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const linkedInData = useMemo(() => combinePartials(linkedInParts.map((part) => part.data)), [linkedInParts]);
  const linkedInUrlValid = !linkedInUrl || Boolean(parseLinkedInUrl(linkedInUrl));

  const githubProfileFields: { key: GithubField; label: string; value: string }[] = github
    ? [
        { key: "name", label: "Name", value: github.name },
        { key: "bio", label: "Bio", value: github.bio },
        { key: "location", label: "Location", value: github.location },
        { key: "website", label: "Website", value: github.blog },
        { key: "avatar", label: "Profile photo", value: github.avatarUrl },
        { key: "languages", label: "Programming languages", value: github.languages.join(", ") },
        { key: "profile", label: "GitHub profile link", value: github.profileUrl },
      ]
    : [];
  const availableGithubFields = githubProfileFields.filter((field) => Boolean(field.value));

  const loadGithub = async () => {
    setGithubError("");
    setGithubMessage("");
    const username = parseGithubUsername(githubUrl);
    if (!username) {
      setGithubError("Enter a valid GitHub profile URL, such as https://github.com/octocat.");
      return;
    }
    setGithubLoading(true);
    try {
      const data = await fetchGithubImport(username);
      setGithub(data);
      setGithubFields(
        [
          data.name && "name",
          data.bio && "bio",
          data.location && "location",
          data.blog && "website",
          data.avatarUrl && "avatar",
          data.languages.length > 0 && "languages",
          data.profileUrl && "profile",
        ].filter((field): field is GithubField => Boolean(field)),
      );
      setSelectedRepos(data.suggested);
      setGithubMessage(`Found ${data.repos.length} public repositories. Recommended original projects are selected; you can change the selection.`);
    } catch (error) {
      setGithubError(error instanceof GithubError || error instanceof Error ? error.message : "Could not import that GitHub profile.");
      setGithub(null);
    } finally {
      setGithubLoading(false);
    }
  };

  const loadLinkedInFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setLinkedInError("");
    setLinkedInMessage("");
    setLinkedInLoading(true);
    try {
      const nextParts = [...linkedInParts];
      const errors: string[] = [];
      for (const file of Array.from(files)) {
        if (!file.name.toLowerCase().endsWith(".csv") || file.size > LINKEDIN_FILE_LIMIT) {
          errors.push(`${file.name}: select a LinkedIn CSV file no larger than 2 MB.`);
          continue;
        }
        const parsed = parseLinkedInExportCsv(file.name, await file.text());
        if (!parsed) {
          errors.push(`${file.name}: this is not a supported export file. Try Profile, Positions, Education, Skills or Certifications CSV.`);
          continue;
        }
        const existingIndex = nextParts.findIndex((part) => part.fileName.toLowerCase() === file.name.toLowerCase());
        const part = { fileName: file.name, data: parsed };
        if (existingIndex >= 0) nextParts[existingIndex] = part;
        else nextParts.push(part);
      }
      if (nextParts.length > 0) {
        const data = combinePartials(nextParts.map((part) => part.data));
        setLinkedInParts(nextParts);
        setLinkedInFields(LINKEDIN_FIELDS.filter(({ key }) => Boolean(data[key])).map(({ key }) => key));
        setSelectedExperience((data.experience ?? []).map((item) => item.id));
        setSelectedEducation((data.education ?? []).map((item) => item.id));
        setSelectedSkills(data.skills ?? []);
        setSelectedCertifications((data.certifications ?? []).map((item) => item.id));
        setLinkedInMessage(`Imported data from ${nextParts.length} CSV file${nextParts.length === 1 ? "" : "s"}. Choose what to add to your portfolio.`);
      }
      if (errors.length) setLinkedInError(errors.join(" "));
    } catch (error) {
      setLinkedInError(error instanceof Error ? error.message : "Could not read the selected LinkedIn export files.");
    } finally {
      setLinkedInLoading(false);
    }
  };

  const applyGithub = () => {
    if (!github) return;
    setGithubMessage(onApplyGithub({
      data: github,
      fields: githubFields,
      repos: github.repos.filter((repo) => selectedRepos.includes(repo.name)),
    }));
  };

  const applyLinkedIn = () => {
    setLinkedInMessage(onApplyLinkedIn({
      data: linkedInData,
      fields: linkedInFields,
      experienceIds: selectedExperience,
      educationIds: selectedEducation,
      skills: selectedSkills,
      certificationIds: selectedCertifications,
      profileUrl: includeLinkedInUrl && linkedInUrlValid ? (parseLinkedInUrl(linkedInUrl) ?? "") : "",
    }));
  };

  return (
    <section className="space-y-4 border-t border-line pt-5">
      <div>
        <h2 className="text-sm font-semibold">Import profile data</h2>
        <p className="mt-1 text-xs text-muted">Review every field and project before adding it. Checked profile fields replace their current values; selected lists merge. Imports are processed in this browser.</p>
      </div>

      <div className="space-y-3 rounded-xl border border-line p-4">
        <h3 className="flex items-center gap-2 text-sm font-medium"><GitBranch className="size-4 text-accent" aria-hidden /> GitHub</h3>
        <div className="flex flex-wrap gap-2">
          <input aria-label="GitHub profile URL" value={githubUrl} onChange={(event) => setGithubUrlDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void loadGithub(); }} placeholder="https://github.com/username" className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 text-sm" />
          <Button size="sm" variant="secondary" loading={githubLoading} onClick={() => void loadGithub()}>{github ? "Refresh" : "Import"}</Button>
        </div>
        {githubError && <Notice tone="error">{githubError}</Notice>}
        {github && (
          <div className="space-y-3">
            <p className="text-xs text-muted">{github.name || github.username} · {github.publicRepos} public repos · {github.followers} followers. Select profile details and projects to include.</p>
            <fieldset className="space-y-1">
              <legend className="mb-1 text-xs font-medium">Profile details</legend>
              {availableGithubFields.map((field) => (
                <label key={field.key} className="flex cursor-pointer items-start gap-2 rounded-md p-2 text-xs hover:bg-surface2">
                  <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={githubFields.includes(field.key)} onChange={() => toggleValue(field.key, githubFields, setGithubFields)} />
                  <span><strong>{field.label}:</strong> {field.value}</span>
                </label>
              ))}
            </fieldset>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium">Repositories ({selectedRepos.length} selected)</p>
              <div className="flex gap-2 text-xs">
                <button type="button" className="text-accent hover:underline" onClick={() => setSelectedRepos(github.suggested)}>Select recommended</button>
                <button type="button" className="text-muted hover:underline" onClick={() => setSelectedRepos([])}>Clear</button>
              </div>
            </div>
            <ul className="max-h-64 space-y-1 overflow-y-auto">
              {github.repos.map((repo) => (
                <li key={repo.name}>
                  <label className="flex cursor-pointer items-start gap-2 rounded-md p-2 text-xs hover:bg-surface2">
                    <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={selectedRepos.includes(repo.name)} onChange={() => toggleValue(repo.name, selectedRepos, setSelectedRepos)} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-medium">
                        {repo.name}
                        {repo.language && <span className="text-muted">{repo.language}</span>}
                        {repo.stars > 0 && <span className="inline-flex items-center gap-0.5 text-muted"><Star className="size-3" />{repo.stars}</span>}
                        {repo.fork && <span className="text-muted">Fork</span>}
                        {repo.archived && <span className="text-muted">Archived</span>}
                      </span>
                      {repo.description && <span className="mt-0.5 block text-muted">{repo.description}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <Button size="sm" disabled={githubFields.length === 0 && selectedRepos.length === 0} onClick={applyGithub}>Add selected GitHub data</Button>
          </div>
        )}
        {githubMessage && <p className="text-xs text-muted" role="status">{githubMessage}</p>}
      </div>

      <div className="space-y-3 rounded-xl border border-line p-4">
        <h3 className="flex items-center gap-2 text-sm font-medium"><Briefcase className="size-4 text-accent" aria-hidden /> LinkedIn</h3>
        <input aria-label="LinkedIn profile URL" value={linkedInUrl} onChange={(event) => { setLinkedInUrlDraft(event.target.value); setIncludeLinkedInUrlOverride(Boolean(parseLinkedInUrl(event.target.value))); }} placeholder="https://www.linkedin.com/in/your-profile" className="h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm" />
        <p className="text-xs text-muted">A profile URL can be added as a portfolio link, but LinkedIn does not allow importing profile details from a URL. Upload CSVs from LinkedIn&apos;s official data export instead.</p>
        {!linkedInUrlValid && <Notice tone="warn">Enter a LinkedIn profile URL (linkedin.com/in/…) to add it as a profile link.</Notice>}
        {linkedInUrlValid && parseLinkedInUrl(linkedInUrl) && (
          <label className="flex items-start gap-2 text-xs">
            <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={includeLinkedInUrl} onChange={(event) => setIncludeLinkedInUrlOverride(event.target.checked)} />
            <span>Add LinkedIn profile link: {parseLinkedInUrl(linkedInUrl)}</span>
          </label>
        )}
        <Button size="sm" variant="secondary" loading={linkedInLoading} icon={<Upload className="size-4" />} onClick={() => fileInput.current?.click()}>
          Upload LinkedIn export CSVs
        </Button>
        <input ref={fileInput} type="file" accept=".csv,text/csv" multiple className="sr-only" aria-label="Upload LinkedIn export CSV files" onChange={(event) => { void loadLinkedInFiles(event.target.files); event.target.value = ""; }} />
        {linkedInParts.length === 0 && includeLinkedInUrl && linkedInUrlValid && parseLinkedInUrl(linkedInUrl) && (
          <Button size="sm" variant="secondary" onClick={applyLinkedIn}>Add LinkedIn profile link only</Button>
        )}
        {linkedInError && <Notice tone="error">{linkedInError}</Notice>}
        {linkedInParts.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs text-muted">Imported: {linkedInParts.map((part) => part.fileName).join(", ")}</p>
            {LINKEDIN_FIELDS.some(({ key }) => Boolean(linkedInData[key])) && (
              <fieldset className="space-y-1">
                <legend className="mb-1 text-xs font-medium">Profile details</legend>
                {LINKEDIN_FIELDS.filter(({ key }) => Boolean(linkedInData[key])).map(({ key, label }) => (
                  <label key={key} className="flex cursor-pointer items-start gap-2 rounded-md p-2 text-xs hover:bg-surface2">
                    <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={linkedInFields.includes(key)} onChange={() => toggleValue(key, linkedInFields, setLinkedInFields)} />
                    <span><strong>{label}:</strong> {linkedInData[key]}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {(linkedInData.experience?.length ?? 0) > 0 && (
              <fieldset className="space-y-1">
                <legend className="mb-1 text-xs font-medium">Experience ({selectedExperience.length} selected)</legend>
                {linkedInData.experience?.map((item) => (
                  <label key={item.id} className="flex cursor-pointer items-start gap-2 rounded-md p-2 text-xs hover:bg-surface2">
                    <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={selectedExperience.includes(item.id)} onChange={() => toggleValue(item.id, selectedExperience, setSelectedExperience)} />
                    <span>{item.role || "Role"}{item.company ? ` · ${item.company}` : ""}{item.start ? ` · ${item.start}` : ""}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {(linkedInData.education?.length ?? 0) > 0 && (
              <fieldset className="space-y-1">
                <legend className="mb-1 text-xs font-medium">Education ({selectedEducation.length} selected)</legend>
                {linkedInData.education?.map((item) => (
                  <label key={item.id} className="flex cursor-pointer items-start gap-2 rounded-md p-2 text-xs hover:bg-surface2">
                    <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={selectedEducation.includes(item.id)} onChange={() => toggleValue(item.id, selectedEducation, setSelectedEducation)} />
                    <span>{item.school}{item.degree ? ` · ${item.degree}` : ""}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {linkedInData.skills && linkedInData.skills.length > 0 && (
              <fieldset className="space-y-1">
                <legend className="mb-1 text-xs font-medium">Skills ({selectedSkills.length} selected)</legend>
                {linkedInData.skills.map((skill) => (
                  <label key={skill} className="flex cursor-pointer items-start gap-2 rounded-md p-2 text-xs hover:bg-surface2">
                    <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={selectedSkills.includes(skill)} onChange={() => toggleValue(skill, selectedSkills, setSelectedSkills)} />
                    <span>{skill}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {(linkedInData.certifications?.length ?? 0) > 0 && (
              <fieldset className="space-y-1">
                <legend className="mb-1 text-xs font-medium">Certifications ({selectedCertifications.length} selected)</legend>
                {linkedInData.certifications?.map((item) => (
                  <label key={item.id} className="flex cursor-pointer items-start gap-2 rounded-md p-2 text-xs hover:bg-surface2">
                    <input type="checkbox" className="mt-0.5 accent-[var(--accent)]" checked={selectedCertifications.includes(item.id)} onChange={() => toggleValue(item.id, selectedCertifications, setSelectedCertifications)} />
                    <span>{item.name}{item.issuer ? ` · ${item.issuer}` : ""}</span>
                  </label>
                ))}
              </fieldset>
            )}
            <Button size="sm" disabled={linkedInFields.length === 0 && selectedExperience.length === 0 && selectedEducation.length === 0 && selectedSkills.length === 0 && selectedCertifications.length === 0 && !(includeLinkedInUrl && linkedInUrlValid && parseLinkedInUrl(linkedInUrl))} onClick={applyLinkedIn}>Add selected LinkedIn data</Button>
          </div>
        )}
        {linkedInMessage && <p className="text-xs text-muted" role="status">{linkedInMessage}</p>}
      </div>
    </section>
  );
}
