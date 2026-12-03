import Link from "next/link";
import { MotionReveal } from "@/components/motion-reveal";
import { getMetrics } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function Home() {
  const metrics = getMetrics();

  return (
    <main className="min-h-screen grid-bg">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="font-display text-xl font-semibold tracking-tight">Aegisnet</span>
        <nav className="hidden items-center gap-6 text-sm text-muted md:flex">
          <Link href="/about" className="hover:text-ink">About</Link>
          <Link href="/login" className="text-ink hover:text-accent">Sign in</Link>
        </nav>
      </header>

      <MotionReveal className="mx-auto max-w-6xl px-6 pt-24 pb-32">
        <p data-reveal className="text-xs text-muted">
          <span className="text-accent">$</span> security operations console<span className="terminal-caret" />
        </p>
        <h1 data-reveal className="mt-6 font-display text-6xl font-normal leading-[0.95] tracking-tight md:text-8xl">
          <span className="block">See the network</span>
          <span className="block italic text-muted">the way an attacker does.</span>
        </h1>
        <p data-reveal className="mt-8 max-w-xl text-lg text-muted">
          Aegisnet correlates alerts, host telemetry, and audit events into one console so your team triages faster and responds with confidence.
        </p>
        <div data-reveal className="mt-10 flex flex-wrap gap-3">
          <Link href="/login" className="rounded-md bg-ink px-5 py-3 text-sm font-medium text-bg hover:opacity-90">
            Open console
          </Link>
          <Link href="/about" className="rounded-md border border-border px-5 py-3 text-sm text-ink hover:bg-surface">
            How it works
          </Link>
        </div>

        <div data-reveal className="mt-24 grid grid-cols-2 gap-px border border-border bg-border md:grid-cols-4">
          {[
            { label: "Events logged", value: metrics.totalEvents.toLocaleString() },
            { label: "Active alerts", value: metrics.activeAlerts },
            { label: "Alerts triaged", value: metrics.triagedAlerts },
            { label: "Open incidents", value: metrics.incidentsOpen },
          ].map((s) => (
            <div key={s.label} className="bg-bg p-6">
              <p className="text-xs text-muted">{s.label}</p>
              <p className="mt-2 font-display text-3xl font-normal">{s.value}</p>
            </div>
          ))}
        </div>
      </MotionReveal>

      <section id="features" className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="font-display text-4xl font-normal tracking-tight">Built for the SOC</h2>
          <p className="mt-3 max-w-xl text-muted">
            Everything your analysts need to detect, investigate, and respond — powered by real, persisted events.
          </p>
          <div className="mt-16 grid gap-px border border-border bg-border md:grid-cols-3">
            {[
              { title: "Alert triage", body: "Severity-scored alerts with persisted acknowledge, resolve, and dismiss actions." },
              { title: "Live host telemetry", body: "Process heap, store latency, and service readiness measured from this machine." },
              { title: "Incident tracking", body: "Critical acknowledgements open incidents automatically with full context." },
              { title: "Audit logs", body: "Every login, failed attempt, 2FA change, and triage action is recorded." },
              { title: "Email alerts", body: "Sign-in notifications and alert emails via Resend when configured." },
              { title: "Access control", body: "JWT sessions, bcrypt hashing, and TOTP two-factor authentication." },
            ].map((f) => (
              <div key={f.title} className="bg-bg p-8">
                <h3 className="font-display text-xl font-normal">{f.title}</h3>
                <p className="mt-3 text-sm text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-24 text-center">
          <h2 className="font-display text-4xl font-normal tracking-tight">Ready to investigate?</h2>
          <p className="mt-3 text-muted">Create an account to enter the console.</p>
          <Link href="/login" className="mt-8 inline-block rounded-md bg-ink px-6 py-3 text-sm font-medium text-bg hover:opacity-90">
            Sign in
          </Link>
        </div>
      </section>

      <footer className="border-t border-border px-6 py-8 text-center text-xs text-muted">
        Aegisnet. Data is generated from real console events.
      </footer>
    </main>
  );
}
