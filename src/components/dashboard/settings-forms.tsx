"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { VerifyBanner } from "@/components/auth/forms";
import { Button } from "@/components/ui/button";
import { TextArea, TextInput } from "@/components/ui/form";
import { Card, Notice } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client";
import { fileToAvatarDataUrl } from "@/lib/image";

export interface ProfileValues {
  fullName: string;
  professionalTitle: string;
  biography: string;
  location: string;
  website: string;
  githubUrl: string;
  linkedinUrl: string;
  avatarUrl: string;
}

export function ProfileForm({ initial }: { initial: ProfileValues }) {
  const { toast } = useToast();
  const [v, setV] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof ProfileValues) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/profile", { method: "PATCH", body: v });
      toast("Profile saved.", "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Card className="p-6">
      <h2 className="mb-1 font-medium">Profile</h2>
      <p className="mb-5 text-sm text-muted">Used to pre-fill new portfolios.</p>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 sm:col-span-2">
          <div className="grid size-14 place-items-center overflow-hidden rounded-full border border-line bg-surface2 text-muted">{v.avatarUrl ? <img src={v.avatarUrl} alt="Profile" className="size-full object-cover" /> : (v.fullName[0] ?? "?").toUpperCase()}</div>
          <label className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-line px-3 text-sm hover:bg-surface2">
            Change photo
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                setV({ ...v, avatarUrl: await fileToAvatarDataUrl(f) });
              } catch (err) {
                toast(errorMessage(err), "error");
              }
            }} />
          </label>
        </div>
        <TextInput label="Full name" value={v.fullName} onChange={set("fullName")} />
        <TextInput label="Professional title" value={v.professionalTitle} onChange={set("professionalTitle")} />
        <TextArea wrapperClassName="sm:col-span-2" label="Biography" value={v.biography} onChange={set("biography")} rows={3} />
        <TextInput label="Location" value={v.location} onChange={set("location")} />
        <TextInput label="Website" value={v.website} onChange={set("website")} />
        <TextInput label="GitHub URL" value={v.githubUrl} onChange={set("githubUrl")} />
        <TextInput label="LinkedIn URL" value={v.linkedinUrl} onChange={set("linkedinUrl")} />
        <div className="sm:col-span-2">
          <Button type="submit" loading={saving}>Save profile</Button>
        </div>
      </form>
    </Card>
  );
}

export function AccountSection({ email, verified, hasPassword }: { email: string; verified: boolean; hasPassword: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [mode, setMode] = useState<"data" | "account" | null>(null);
  const [confirm, setConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => {
    setMode(null);
    setConfirm("");
    setPassword("");
    setError("");
  };
  const run = async () => {
    if (!mode) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/account", { method: "DELETE", body: { scope: mode, confirm: "DELETE", password: hasPassword ? password : undefined } });
      if (mode === "account") {
        window.location.assign("/");
        return;
      }
      toast("All portfolio data was deleted.", "success");
      close();
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Card className="p-6">
        <h2 className="mb-1 font-medium">Account</h2>
        <p className="text-sm text-muted">Signed in as <strong className="text-fg">{email}</strong></p>
        <div className="mt-4">{verified ? <Notice tone="success">Your email address is verified.</Notice> : <VerifyBanner />}</div>
      </Card>
      <Card className="border-danger/30 p-6">
        <h2 className="mb-1 font-medium text-danger">Danger zone</h2>
        <p className="mb-5 text-sm text-muted">Deletion is permanent. Stored resumes, imports, READMEs and export files are removed with it.</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setMode("data")}>Delete all my portfolio data</Button>
          <Button variant="danger" onClick={() => setMode("account")}>Delete my account</Button>
        </div>
      </Card>
      <ConfirmDialog
        open={mode !== null}
        onClose={close}
        loading={busy}
        confirmLabel={mode === "account" ? "Delete account" : "Delete data"}
        title={mode === "account" ? "Delete your account?" : "Delete all portfolio data?"}
        description={mode === "account" ? "This removes your account and everything in it. It can't be undone." : "Portfolios, READMEs, resumes, imports and exports will be deleted. Your account stays."}
        onConfirm={() => confirm === "DELETE" && (hasPassword ? password.length > 0 : true) ? void run() : setError(`Type DELETE${hasPassword ? " and enter your password" : ""} to continue.`)}
      >
        <div className="space-y-3 pb-3">
          <TextInput label='Type "DELETE" to confirm' value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          {hasPassword && <TextInput label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />}
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        </div>
      </ConfirmDialog>
    </>
  );
}
