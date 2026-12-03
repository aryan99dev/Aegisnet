"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { validatePasswordStrength } from "@/lib/password";

function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const v = validatePasswordStrength(password);
  const pct = ((v.score + 1) / 5) * 100;
  const color = v.score >= 3 ? "bg-success" : v.score >= 2 ? "bg-warning" : "bg-danger";
  return (
    <div className="mt-2">
      <div className="h-1 w-full bg-surface-2">
        <div className={`h-1 ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      {v.errors.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-muted">
          {v.errors.map((e) => (
            <li key={e}>• {e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from") ?? "/app";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [step, setStep] = useState<"credentials" | "2fa">("credentials");
  const [challengeToken, setChallengeToken] = useState("");
  const [code, setCode] = useState("");

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitCredentials(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const url = mode === "signup" ? "/api/auth/register" : "/api/auth/login";
      const payload = mode === "signup" ? { email, password, name } : { email, password };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Request failed");
        if (data.details) setError(data.details.join(", "));
        return;
      }
      if (data.requires2fa) {
        setChallengeToken(data.challengeToken);
        setStep("2fa");
        return;
      }
      router.push(from);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function submit2fa(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Verification failed");
        return;
      }
      router.push(from);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-10">
        <p className="mb-3 font-mono text-xs text-muted">
          <span className="text-accent">$</span> aegisnet auth<span className="terminal-caret" />
        </p>
        <h1 className="font-display text-3xl font-normal tracking-tight">
          {step === "2fa" ? "Two-factor verification" : mode === "signin" ? "Sign in" : "Create account"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {step === "2fa"
            ? "Enter the code from your authenticator app."
            : mode === "signin"
              ? "Welcome back to Aegisnet."
              : "Start with a strong password."}
        </p>
      </div>

      {step === "credentials" ? (
        <form onSubmit={submitCredentials} className="space-y-5">
          {mode === "signup" && (
            <div>
              <label className="block text-xs text-muted" htmlFor="name">Name</label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full border-b border-border bg-transparent px-0 py-2 text-ink outline-none focus:border-accent"
              />
            </div>
          )}
          <div>
            <label className="block text-xs text-muted" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full border-b border-border bg-transparent px-0 py-2 text-ink outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs text-muted" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full border-b border-border bg-transparent px-0 py-2 text-ink outline-none focus:border-accent"
            />
            {mode === "signup" && <PasswordStrength password={password} />}
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-ink py-2.5 text-sm font-medium text-bg hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>
      ) : (
        <form onSubmit={submit2fa} className="space-y-5">
          <div>
            <label className="block text-xs text-muted" htmlFor="code">Verification code</label>
            <input
              id="code"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1 w-full border-b border-border bg-transparent px-0 py-2 text-center font-mono text-2xl tracking-[0.5em] text-ink outline-none focus:border-accent"
            />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-ink py-2.5 text-sm font-medium text-bg hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify"}
          </button>
          <button
            type="button"
            onClick={() => { setStep("credentials"); setCode(""); setError(""); }}
            className="w-full text-xs text-muted hover:text-ink"
          >
            Back
          </button>
        </form>
      )}

      {step === "credentials" && (
        <p className="mt-6 text-center text-xs text-muted">
          {mode === "signin" ? "No account yet? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); }}
            className="text-ink hover:text-accent"
          >
            {mode === "signin" ? "Create one" : "Sign in"}
          </button>
        </p>
      )}
      <p className="mt-4 text-center text-xs text-muted">
        <Link href="/" className="hover:text-ink">Back to home</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Suspense fallback={<div className="text-sm text-muted">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
