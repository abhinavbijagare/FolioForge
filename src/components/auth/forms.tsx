"use client";

import { motion } from "framer-motion";
import { CheckCircle2, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/form";
import { Notice } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/client";

const ERRORS: Record<string, string> = {
  google_not_configured: "Google sign-in isn't configured on this server.",
  google_failed: "Google sign-in failed. Please try again.",
  google_unverified: "Your Google email address isn't verified.",
};

function useForm<T>(action: (values: Record<string, string>) => Promise<T>, onDone: (r: T) => void) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    setError("");
    setLoading(true);
    try {
      onDone(await action(values));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };
  return { error, loading, submit };
}

function GoogleButton() {
  return (
    <a href="/api/auth/google" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface text-sm font-medium hover:bg-surface2">
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
        <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.4z" />
        <path fill="#34A853" d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A12 12 0 0 0 12 24z" />
        <path fill="#FBBC05" d="M5.6 14.7a7.2 7.2 0 0 1 0-4.6v-3H1.8a12 12 0 0 0 0 10.6l3.8-3z" />
        <path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3A12 12 0 0 0 1.8 7.1l3.8 3C6.5 6.8 9 4.8 12 4.8z" />
      </svg>
      Continue with Google
    </a>
  );
}

function Divider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-muted">
      <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function LoginForm({ google, initialError, expired }: { google: boolean; initialError?: string; expired?: boolean }) {
  const router = useRouter();
  const { error, loading, submit } = useForm(
    (v) => api("/api/auth/login", { method: "POST", body: { email: v.email, password: v.password } }),
    () => {
      router.push("/dashboard");
      router.refresh();
    },
  );
  return (
    <>
      {expired && <Notice tone="warn">Your session expired. Please sign in again.</Notice>}
      {initialError && <Notice tone="error">{ERRORS[initialError] ?? "Sign-in failed."}</Notice>}
      {google && (
        <>
          <GoogleButton />
          <Divider />
        </>
      )}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <TextInput label="Email" name="email" type="email" autoComplete="email" required />
        <TextInput label="Password" name="password" type="password" autoComplete="current-password" required />
        <div className="text-right text-xs">
          <Link href="/forgot-password" className="text-muted underline-offset-4 hover:text-fg hover:underline">
            Forgot password?
          </Link>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" loading={loading} className="w-full">
          Sign in
        </Button>
      </form>
    </>
  );
}

export function RegisterForm({ google }: { google: boolean }) {
  const router = useRouter();
  const { error, loading, submit } = useForm(
    (v) => api("/api/auth/register", { method: "POST", body: { email: v.email, password: v.password, fullName: v.fullName } }),
    () => {
      router.push("/dashboard/new");
      router.refresh();
    },
  );
  return (
    <>
      {google && (
        <>
          <GoogleButton />
          <Divider />
        </>
      )}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <TextInput label="Full name" name="fullName" autoComplete="name" required />
        <TextInput label="Email" name="email" type="email" autoComplete="email" required />
        <TextInput label="Password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters." required minLength={8} />
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>
        <p className="text-center text-xs text-muted">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
    </>
  );
}

function DevLink({ link }: { link?: string }) {
  if (!link) return null;
  return (
    <Notice tone="warn">
      <p className="font-medium">Email delivery isn&apos;t configured on this server.</p>
      <p className="mt-1 text-muted">Development mode is showing the link directly:</p>
      <a href={link} className="mt-2 block break-all text-accent underline">
        {link}
      </a>
    </Notice>
  );
}

export function ForgotForm() {
  const [done, setDone] = useState<{ devLink?: string } | null>(null);
  const { error, loading, submit } = useForm((v) => api<{ devLink?: string }>("/api/auth/forgot", { method: "POST", body: { email: v.email } }), setDone);
  if (done)
    return (
      <div className="space-y-4">
        <Notice tone="success">If an account exists for that email, we&apos;ve sent a link to reset your password.</Notice>
        <DevLink link={done.devLink} />
      </div>
    );
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <TextInput label="Email" name="email" type="email" autoComplete="email" required />
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" loading={loading} className="w-full">
        Send reset link
      </Button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const { error, loading, submit } = useForm((v) => api("/api/auth/reset", { method: "POST", body: { token, password: v.password } }), () => {
    setDone(true);
    setTimeout(() => router.push("/login"), 1800);
  });
  if (!token) return <Notice tone="error">This reset link is missing its token. Request a new one.</Notice>;
  if (done) return <Notice tone="success">Password updated. Redirecting to sign in…</Notice>;
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <TextInput label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters." required minLength={8} />
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" loading={loading} className="w-full">
        Update password
      </Button>
    </form>
  );
}

export function VerifyEmail({ token }: { token: string }) {
  const [state, setState] = useState<"loading" | "ok" | "error">(token ? "loading" : "error");
  const [message, setMessage] = useState(token ? "" : "This verification link is missing its token.");
  const started = useRef(false);
  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    api("/api/auth/verify", { method: "POST", body: { token } })
      .then(() => setState("ok"))
      .catch((e) => {
        setMessage(errorMessage(e));
        setState("error");
      });
  }, [token]);
  if (state === "loading") return <p className="text-sm text-muted">Verifying your email…</p>;
  if (state === "error") return <Notice tone="error">{message}</Notice>;
  return (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-4 text-center">
      <CheckCircle2 className="mx-auto size-10 text-success" aria-hidden />
      <p className="text-sm">Your email address is verified.</p>
      <Link href="/dashboard" className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg">
        Continue to dashboard
      </Link>
    </motion.div>
  );
}

export function VerifyBanner() {
  const [state, setState] = useState<{ sent?: boolean; devLink?: string; error?: string; loading?: boolean }>({});
  const resend = async () => {
    setState({ loading: true });
    try {
      const r = await api<{ mail?: { delivered: boolean; devLink?: string } }>("/api/auth/verify", { method: "POST", body: {} });
      setState({ sent: true, devLink: r.mail?.devLink });
    } catch (e) {
      setState({ error: errorMessage(e) });
    }
  };
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
      <MailCheck className="size-4 shrink-0" aria-hidden />
      <span className="flex-1">Verify your email address to secure your account.</span>
      {state.sent ? (
        state.devLink ? (
          <a href={state.devLink} className="text-accent underline">
            Open verification link (dev mode)
          </a>
        ) : (
          <span className="text-muted">Verification email sent.</span>
        )
      ) : (
        <Button size="sm" variant="secondary" loading={state.loading} onClick={resend}>
          Send verification email
        </Button>
      )}
      {state.error && <span className="w-full text-danger">{state.error}</span>}
    </div>
  );
}

export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="w-full max-w-[400px]">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mb-6 mt-1.5 text-sm text-muted">{subtitle}</p>
      <div className="space-y-4">{children}</div>
      {footer && <p className="mt-6 text-center text-sm text-muted">{footer}</p>}
    </motion.div>
  );
}
