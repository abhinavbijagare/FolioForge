"use client";

import { GitBranch, Briefcase, Star, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { ResumeUploader, type UploadedResume } from "@/components/dashboard/resume-uploader";
import { Button } from "@/components/ui/button";
import { TextArea, TextInput } from "@/components/ui/form";
import { Badge, Card, Notice } from "@/components/ui/misc";
import { parseGithubUsername, parseLinkedInUrl } from "@/features/github/url";
import type { GithubImport } from "@/features/github/types";
import { combinePartials, parseLinkedInExportCsv } from "@/features/linkedin/export";
import { api, errorMessage } from "@/lib/client";
import { fileToAvatarDataUrl } from "@/lib/image";
import type { CandidateProfile } from "@/schemas/profile";

export interface Personal {
  fullName: string;
  title: string;
  bio: string;
  email: string;
  location: string;
  website: string;
  github: string;
  linkedin: string;
  avatar: string;
}

export function PersonalStep({ value, onChange }: { value: Personal; onChange: (p: Personal) => void }) {
  const [avatarError, setAvatarError] = useState("");
  const set = (k: keyof Personal) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex items-center gap-4 sm:col-span-2">
        <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-surface2 text-lg font-semibold text-muted">
          {value.avatar ? <img src={value.avatar} alt="Profile preview" className="size-full object-cover" /> : (value.fullName[0] ?? "?").toUpperCase()}
        </div>
        <div>
          <label className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-line bg-surface px-3 text-sm hover:bg-surface2">
            Upload photo (optional)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  setAvatarError("");
                  onChange({ ...value, avatar: await fileToAvatarDataUrl(f) });
                } catch (err) {
                  setAvatarError(errorMessage(err));
                }
              }}
            />
          </label>
          {value.avatar && (
            <button type="button" className="ml-3 text-sm text-muted underline" onClick={() => onChange({ ...value, avatar: "" })}>
              Remove
            </button>
          )}
          {avatarError && <p className="mt-1 text-xs text-danger">{avatarError}</p>}
        </div>
      </div>
      <TextInput label="Full name" value={value.fullName} onChange={set("fullName")} required autoComplete="name" />
      <TextInput label="Professional title" value={value.title} onChange={set("title")} placeholder="Full-stack developer" />
      <TextArea wrapperClassName="sm:col-span-2" label="Short biography" value={value.bio} onChange={set("bio")} rows={3} hint="Your own words. Leave blank if you'd rather we draft it from your sources." />
      <TextInput label="Email" type="email" value={value.email} onChange={set("email")} autoComplete="email" />
      <TextInput label="Location (optional)" value={value.location} onChange={set("location")} />
      <TextInput label="Website (optional)" value={value.website} onChange={set("website")} placeholder="https://" />
      <TextInput label="GitHub URL" value={value.github} onChange={set("github")} placeholder="https://github.com/username" />
      <TextInput wrapperClassName="sm:col-span-2" label="LinkedIn URL" value={value.linkedin} onChange={set("linkedin")} placeholder="https://www.linkedin.com/in/…" />
    </div>
  );
}

export interface ImportState {
  github: GithubImport | null;
  selectedRepos: string[];
  linkedin: Partial<CandidateProfile>;
  linkedinFiles: string[];
  resume: UploadedResume | null;
}

function GithubCard({ url, state, onChange }: { url: string; state: ImportState; onChange: (s: ImportState) => void }) {
  const [input, setInput] = useState(url);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const gh = state.github;
  const run = async () => {
    setError("");
    if (!parseGithubUsername(input)) return setError("That doesn't look like a GitHub profile URL. Try https://github.com/your-username.");
    setLoading(true);
    try {
      const data = await api<GithubImport>("/api/github/import", { method: "POST", body: { url: input } });
      onChange({ ...state, github: data, selectedRepos: data.suggested });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };
  const toggle = (name: string) => onChange({ ...state, selectedRepos: state.selectedRepos.includes(name) ? state.selectedRepos.filter((n) => n !== name) : [...state.selectedRepos, name] });
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center gap-2 font-medium">
        <GitBranch className="size-4 text-accent" aria-hidden /> GitHub
        {gh && <Badge tone="success">Imported</Badge>}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[240px] flex-1">
          <TextInput label="Profile URL" value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://github.com/username" onKeyDown={(e) => e.key === "Enter" && void run()} />
        </div>
        <Button onClick={run} loading={loading} variant="secondary">
          {gh ? "Re-import" : "Import"}
        </Button>
      </div>
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
      {gh && (
        <div className="mt-4">
          <p className="text-sm text-muted">
            <strong className="text-fg">{gh.name || gh.username}</strong> · {gh.publicRepos} public repositories. Select the projects to feature ({state.selectedRepos.length} selected).
          </p>
          <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {gh.repos.map((r) => (
              <li key={r.name}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-2.5 text-sm hover:bg-surface2">
                  <input type="checkbox" className="mt-1 size-4 accent-[var(--accent)]" checked={state.selectedRepos.includes(r.name)} onChange={() => toggle(r.name)} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-medium">
                      {r.name}
                      {r.fork && <Badge>Fork</Badge>}
                      {r.language && <Badge>{r.language}</Badge>}
                      {r.stars > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-xs text-muted">
                          <Star className="size-3" /> {r.stars}
                        </span>
                      )}
                    </span>
                    {r.description && <span className="mt-0.5 block text-muted">{r.description}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function LinkedInCard({ url, state, onChange }: { url: string; state: ImportState; onChange: (s: ImportState) => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const l = state.linkedin;
  const set = (patch: Partial<CandidateProfile>) => onChange({ ...state, linkedin: { ...l, ...patch } });
  const urlValid = !url || Boolean(parseLinkedInUrl(url));
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    const parts: Partial<CandidateProfile>[] = [];
    const names: string[] = [];
    for (const f of Array.from(files)) {
      if (!f.name.toLowerCase().endsWith(".csv") || f.size > 2 * 1024 * 1024) {
        setError(`${f.name}: choose CSV files from your LinkedIn data export (max 2 MB each).`);
        continue;
      }
      const parsed = parseLinkedInExportCsv(f.name, await f.text());
      if (parsed) {
        parts.push(parsed);
        names.push(f.name);
      } else setError(`${f.name} isn't a recognised export file (Profile, Positions, Education, Skills, Certifications).`);
    }
    if (parts.length) {
      const merged = combinePartials([l, ...parts]);
      onChange({ ...state, linkedin: merged, linkedinFiles: [...state.linkedinFiles, ...names] });
    }
  };
  return (
    <Card className="p-5">
      <div className="mb-1 flex items-center gap-2 font-medium">
        <Briefcase className="size-4 text-accent" aria-hidden /> LinkedIn
        {state.linkedinFiles.length > 0 && <Badge tone="success">{state.linkedinFiles.length} file(s) imported</Badge>}
      </div>
      <p className="mb-4 text-sm text-muted">We never scrape LinkedIn. Add details yourself, or upload CSV files from LinkedIn&apos;s official data export.</p>
      {!urlValid && <div className="mb-3"><Notice tone="warn">Your LinkedIn URL on the previous step doesn&apos;t look like a profile link (linkedin.com/in/…). It will still be saved as a link.</Notice></div>}
      <div className="grid gap-3">
        <TextInput label="Professional headline" value={l.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
        <TextArea label="About section" rows={3} value={l.bio ?? ""} onChange={(e) => set({ bio: e.target.value })} />
        <TextInput label="Skills" hint="Separate with commas" value={(l.skills ?? []).join(", ")} onChange={(e) => set({ skills: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
        <div>
          <Button variant="secondary" size="sm" icon={<Upload className="size-4" />} onClick={() => fileInput.current?.click()}>
            Upload LinkedIn export CSVs
          </Button>
          <input ref={fileInput} type="file" accept=".csv,text/csv" multiple className="sr-only" aria-label="Upload LinkedIn export files" onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />
          {state.linkedinFiles.length > 0 && <p className="mt-2 text-xs text-muted">Imported: {state.linkedinFiles.join(", ")}</p>}
          {error && <p className="mt-2 text-xs text-danger">{error}</p>}
        </div>
      </div>
    </Card>
  );
}

export function ImportStep({ personal, state, onChange }: { personal: Personal; state: ImportState; onChange: (s: ImportState) => void }) {
  return (
    <div className="space-y-4">
      <GithubCard url={personal.github} state={state} onChange={onChange} />
      <LinkedInCard url={personal.linkedin} state={state} onChange={onChange} />
      <Card className="p-5">
        <div className="mb-3 font-medium">Resume</div>
        <ResumeUploader value={state.resume} onChange={(resume) => onChange({ ...state, resume })} />
      </Card>
      <p className="text-center text-sm text-muted">All sources are optional — you can also continue and enter details manually in the review step.</p>
    </div>
  );
}
