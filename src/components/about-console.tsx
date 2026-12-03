"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

type TerminalPresetKey = "auth" | "totp" | "triage" | "telemetry";

type TerminalPreset = {
  id: TerminalPresetKey;
  label: string;
  command: string;
  lines: Array<{
    prefix: string;
    text: string;
    tone?: "muted" | "accent" | "success" | "warning" | "ink";
  }>;
};

const TERMINAL_PRESETS: TerminalPreset[] = [
  {
    id: "auth",
    label: "auth",
    command: "aegisnet auth inspect --flow=login",
    lines: [
      { prefix: "POST", text: "/api/auth/login  { email, password }", tone: "ink" },
      { prefix: "hash", text: "bcryptjs.compare(pw, .data/users.json)  cost=12  [ok]", tone: "success" },
      { prefix: "jwt ", text: "jose SignJWT HS256  exp=8h  cookie=aegis_session (httpOnly)", tone: "accent" },
      { prefix: "log ", text: "recordLog('info', 'auth-service', 'Session created')", tone: "muted" },
      { prefix: "mail", text: "sendLoginAlertEmail -> Resend (skipped if RESEND_API_KEY unset)", tone: "muted" },
    ],
  },
  {
    id: "totp",
    label: "totp",
    command: "aegisnet 2fa verify --window=1",
    lines: [
      { prefix: "2fa ", text: "user.totpEnabled === true -> issueChallenge(user)", tone: "warning" },
      { prefix: "jwt ", text: "purpose='2fa'  alg=HS256  exp=5m", tone: "accent" },
      { prefix: "POST", text: "/api/auth/verify-2fa  { challengeToken, code }", tone: "ink" },
      { prefix: "otp ", text: "otpauth TOTP SHA1 digits=6 period=30s  [verified]", tone: "success" },
      { prefix: "sess", text: "upgrade to full session cookie (totpVerified=true)", tone: "success" },
    ],
  },
  {
    id: "triage",
    label: "triage",
    command: "aegisnet alerts triage ALT-BASE-001",
    lines: [
      { prefix: "POST", text: "/api/alerts/ALT-BASE-001/action  { action: 'acknowledge' }", tone: "ink" },
      { prefix: "map ", text: "acknowledge -> investigating | resolve -> resolved | dismiss -> dismissed", tone: "muted" },
      { prefix: "rule", text: "severity === 'critical' && status === 'investigating'", tone: "warning" },
      { prefix: "inc ", text: "auto-opened INC-001 in .data/console.json", tone: "accent" },
      { prefix: "sync", text: "audit log appended & console state persisted", tone: "success" },
    ],
  },
  {
    id: "telemetry",
    label: "telemetry",
    command: "aegisnet sys probe --host",
    lines: [
      { prefix: "host", text: "os.hostname() / os.platform() / os.arch() / vCPU count", tone: "ink" },
      { prefix: "heap", text: "process.memoryUsage().heapUsed sampled live on request", tone: "accent" },
      { prefix: "disk", text: ".data/console.json + .data/users.json read/write latency", tone: "muted" },
      { prefix: "mail", text: "RESEND_API_KEY & SESSION_SECRET env readiness checked", tone: "warning" },
      { prefix: "stat", text: "node status computed from real host runtime [healthy]", tone: "success" },
    ],
  },
];

type PipelineStage = {
  step: string;
  title: string;
  route: string;
  summary: string;
  detail: string;
  command: string;
  output: string[];
  badge: string;
};

const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: "01",
    title: "Register & bcrypt hash",
    route: "POST /api/auth/register",
    summary:
      "Accounts require at least 12 characters with mixed case, a digit, a symbol, and no common words.",
    detail:
      "Passwords are hashed with bcryptjs (12 rounds) and persisted in .data/users.json. The first registered account receives the admin role; subsequent accounts default to analyst.",
    command: "$ curl -s -X POST /api/auth/register -d '{\"email\":\"ops@corp.io\"}'",
    output: [
      "validatePasswordStrength(pw) -> score: 4/4, valid: true",
      "bcrypt.hash(pw, 12)          -> $2b$12$9xK... (salted)",
      "writeUsers(.data/users.json) -> role: admin | analyst",
      "201 Created                  -> aegis_session cookie set",
    ],
    badge: "IAM · bcryptjs",
  },
  {
    step: "02",
    title: "Session & TOTP challenge",
    route: "POST /api/auth/login -> /verify-2fa",
    summary:
      "Signing in issues an HS256 JWT via jose, or pauses behind a 5-minute 2FA challenge if TOTP is enrolled.",
    detail:
      "TOTP secrets are generated with otpauth (SHA1, 6 digits, 30s period) and enrolled via QR data URLs. Verification upgrades the short-lived challenge token into an 8-hour HTTP-only session.",
    command: "$ aegisnet auth verify --challenge=5m --totp=492817",
    output: [
      "verifyPassword()             -> match (constant-time)",
      "issueChallenge(user)         -> JWT purpose:'2fa', exp:5m",
      "verifyTotp(secret, 492817)   -> delta: 0 (within window)",
      "issueSession(user, true)     -> HTTP-only aegis_session (8h)",
    ],
    badge: "Auth · jose + otpauth",
  },
  {
    step: "03",
    title: "Persist events & notify",
    route: "src/lib/store.ts + src/lib/email.ts",
    summary:
      "Every login, failed attempt, and 2FA change writes an audit entry and optionally triggers outbound email.",
    detail:
      "Failed sign-ins automatically raise a medium-severity IAM alert and record the client IP. When RESEND_API_KEY is present, login notices go to the user and alerts go to ALERT_EMAIL or the primary account.",
    command: "$ tail -n 4 .data/console.json | jq '.logs[]'",
    output: [
      "[warn ] auth-service  Failed sign-in for ops@corp.io from 127.0.0.1",
      "[alert] IAM           ALT-104 created (severity: medium)",
      "[info ] mail-relay    Resend dispatch -> primary operator inbox",
      "[info ] auth-service  Session created for ops@corp.io",
    ],
    badge: "Audit · Resend",
  },
  {
    step: "04",
    title: "Triage & auto-escalation",
    route: "POST /api/alerts/[id]/action",
    summary:
      "Analysts acknowledge, resolve, or dismiss alerts with immediate persistence and automatic incident creation.",
    detail:
      "Acknowledging a critical alert automatically opens an active incident in .data/console.json if one is not already linked, while every state change is appended to the audit stream.",
    command: "$ curl -s -X POST /api/alerts/ALT-BASE-001/action -d '{\"action\":\"acknowledge\"}'",
    output: [
      "action: 'acknowledge'        -> status: 'investigating'",
      "severity === 'critical'      -> incident threshold met",
      "incidents.unshift(INC-001)   -> owner: SOC Queue",
      "200 OK                       -> { ok: true, alert }",
    ],
    badge: "SOC · Triage",
  },
  {
    step: "05",
    title: "Measure real host telemetry",
    route: "GET /api/nodes & /api/system",
    summary:
      "Node health, heap usage, and configuration readiness come directly from the running host—no fake generators.",
    detail:
      "Baseline alerts inspect SESSION_SECRET, RESEND_API_KEY, and admin TOTP enrollment at startup so operators immediately see real posture gaps on the machine.",
    command: "$ aegisnet system status --live",
    output: [
      "runtime   node os.hostname() / vCPU / platform",
      "memory    process.memoryUsage().heapUsed live",
      "posture   SESSION_SECRET & 2FA enrollment audited",
      "store     .data/console.json (max 250 logs / 100 alerts)",
    ],
    badge: "Telemetry · node:os",
  },
];

const STACK_PRIMITIVES = [
  {
    name: "bcryptjs (cost 12)",
    role: "Password hashing",
    detail: "Salted adaptive hashing paired with a 12-character strength validator and common-word blocklist.",
  },
  {
    name: "jose (HS256)",
    role: "Stateless tokens",
    detail: "Signs 8-hour HTTP-only session cookies and 5-minute scoped 2FA challenge JWTs.",
  },
  {
    name: "otpauth + qrcode",
    role: "Second factor",
    detail: "RFC-compliant 6-digit TOTP verification with QR code enrollment in Settings.",
  },
  {
    name: ".data/*.json",
    role: "Local persistence",
    detail: "Gitignored JSON store for users, alerts, incidents, and bounded audit logs without external DB setup.",
  },
  {
    name: "Resend SDK",
    role: "Outbound alerts",
    detail: "Optional sign-in notifications and alert emails routed to ALERT_EMAIL or the primary operator.",
  },
  {
    name: "node:os telemetry",
    role: "Host metrics",
    detail: "CPU, memory, uptime, and config posture sampled directly from the host running the console.",
  },
];

const TONE_CLASS: Record<NonNullable<TerminalPreset["lines"][number]["tone"]>, string> = {
  muted: "text-muted",
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  ink: "text-ink",
};

export function AboutConsole() {
  const rootRef = useRef<HTMLDivElement>(null);
  const terminalBodyRef = useRef<HTMLDivElement>(null);
  const inspectorBodyRef = useRef<HTMLDivElement>(null);

  const [activePreset, setActivePreset] = useState<TerminalPresetKey>("auth");
  const [replayCount, setReplayCount] = useState(0);
  const [activeStageIndex, setActiveStageIndex] = useState(0);

  const currentPreset =
    TERMINAL_PRESETS.find((p) => p.id === activePreset) ?? TERMINAL_PRESETS[0];
  const currentStage = PIPELINE_STAGES[activeStageIndex] ?? PIPELINE_STAGES[0];

  // Hero terminal line reveal on tab switch or replay (StrictMode safe with gsap.context)
  useEffect(() => {
    const container = terminalBodyRef.current;
    if (!container) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-term-line]",
        { opacity: 0, x: -10 },
        {
          opacity: 1,
          x: 0,
          duration: 0.35,
          stagger: 0.075,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    }, container);

    return () => ctx.revert();
  }, [activePreset, replayCount]);

  // Subtle flash/slide when active pipeline stage changes in sticky terminal
  useEffect(() => {
    const inspector = inspectorBodyRef.current;
    if (!inspector) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-inspector-line]",
        { opacity: 0, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          stagger: 0.045,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    }, inspector);

    return () => ctx.revert();
  }, [activeStageIndex]);

  // Page-wide ScrollTrigger choreography
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      // 1. Scroll progress bar inside sticky pipeline terminal
      gsap.fromTo(
        ".pipeline-progress-fill",
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".pipeline-section",
            start: "top center",
            end: "bottom center",
            scrub: 0.25,
          },
        }
      );

      // 2. Activate each stage in the sticky terminal as its card crosses the viewport center
      const stageEls = gsap.utils.toArray<HTMLElement>("[data-stage-index]");
      stageEls.forEach((el, idx) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 58%",
          end: "bottom 42%",
          onEnter: () => setActiveStageIndex(idx),
          onEnterBack: () => setActiveStageIndex(idx),
        });
      });

      // 3. SVG signal-flow stroke draw on scroll
      const paths = gsap.utils.toArray<SVGPathElement>(".flow-svg-path");
      paths.forEach((path) => {
        const length = path.getTotalLength();
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
      });

      gsap.to(".flow-svg-path", {
        strokeDashoffset: 0,
        duration: 1.1,
        stagger: 0.16,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".flow-diagram",
          start: "top 82%",
          once: true,
        },
      });

      gsap.fromTo(
        ".flow-node",
        { opacity: 0.25, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.1,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".flow-diagram",
            start: "top 82%",
            once: true,
          },
        }
      );

      // 4. Primitives grid reveal
      gsap.fromTo(
        ".primitive-cell",
        { opacity: 0.15, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.06,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: ".primitives-grid",
            start: "top 84%",
            once: true,
          },
        }
      );
    }, root);

    // Refresh after app/template.tsx entrance settles (~450ms)
    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 550);

    return () => {
      window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, []);

  function jumpToStage(index: number) {
    setActiveStageIndex(index);
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-stage-index="${index}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div ref={rootRef} className="min-h-screen bg-bg text-ink grid-bg">
      {/* Header aligned with src/app/page.tsx */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="font-display text-xl font-semibold tracking-tight hover:text-accent">
          Aegisnet
        </Link>
        <nav className="flex items-center gap-6 text-sm text-muted">
          <Link href="/" className="hover:text-ink">
            Overview
          </Link>
          <Link href="/about" className="text-ink">
            About
          </Link>
          <Link href="/login" className="text-ink hover:text-accent">
            Sign in
          </Link>
        </nav>
      </header>

      {/* Hero + Interactive SOC Terminal */}
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-24">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs text-muted">
              <span className="text-accent">$</span> aegisnet about --architecture
              <span className="terminal-caret" />
            </p>
            <h1 className="mt-6 font-display text-5xl font-normal leading-[0.98] tracking-tight sm:text-6xl">
              <span className="block">Built for real triage,</span>
              <span className="block italic text-muted">not demo theater.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-muted">
              Aegisnet replaces hardcoded demo credentials with bcrypt-hashed accounts,
              short-lived 2FA JWT challenges, persisted triage state, and live host telemetry.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                data-btn
                className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-bg hover:opacity-90"
              >
                Open console
              </Link>
              <a
                href="#pipeline"
                data-btn
                className="rounded-md border border-border px-5 py-2.5 text-sm text-ink hover:bg-surface"
              >
                Inspect pipeline
              </a>
            </div>
          </div>

          {/* Interactive Terminal Window */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-2xl shadow-black/40">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-danger/70" />
                  <span className="h-2 w-2 rounded-full bg-warning/70" />
                  <span className="h-2 w-2 rounded-full bg-success/70" />
                  <span className="ml-2 font-mono text-xs text-muted">tty0 · aegisnet-core</span>
                </div>
                <div className="flex items-center gap-1">
                  {TERMINAL_PRESETS.map((preset) => {
                    const active = preset.id === activePreset;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setActivePreset(preset.id)}
                        className={cn(
                          "rounded px-2 py-0.5 font-mono text-xs transition-colors",
                          active
                            ? "bg-accent/20 text-ink border border-accent/40"
                            : "text-muted hover:text-ink"
                        )}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setReplayCount((c) => c + 1)}
                    className="ml-1 rounded border border-border px-2 py-0.5 font-mono text-xs text-muted hover:text-ink"
                    title="Replay terminal trace"
                  >
                    replay
                  </button>
                </div>
              </div>

              <div ref={terminalBodyRef} className="p-5 font-mono text-xs leading-6">
                <div className="flex items-center gap-2 text-ink">
                  <span className="text-accent">$</span>
                  <span>{currentPreset.command}</span>
                </div>
                <div className="mt-4 space-y-2 border-l border-border pl-3">
                  {currentPreset.lines.map((line, i) => (
                    <div
                      key={`${currentPreset.id}-${i}`}
                      data-term-line
                      className="flex items-start gap-3"
                    >
                      <span className="shrink-0 text-muted">[{line.prefix}]</span>
                      <span className={TONE_CLASS[line.tone ?? "ink"]}>{line.text}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted">
                  <span>store: .data/console.json</span>
                  <span className="flex items-center gap-1.5 text-success">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    ready
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scroll-Triggered 5-Stage Pipeline */}
      <section id="pipeline" className="pipeline-section border-t border-border bg-bg/90">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="max-w-2xl">
            <p className="font-mono text-xs text-muted">
              <span className="text-accent">$</span> scroll to step through request lifecycle
            </p>
            <h2 className="mt-3 font-display text-4xl font-normal tracking-tight">
              How Aegisnet works
            </h2>
            <p className="mt-3 text-muted">
              Scroll through the five operational stages below. The terminal inspector tracks your
              position and previews the exact routes, tokens, and store updates.
            </p>
          </div>

          <div className="mt-14 grid items-start gap-10 lg:grid-cols-12">
            {/* Left: 5 ScrollTrigger-monitored steps */}
            <div className="space-y-6 lg:col-span-6">
              {PIPELINE_STAGES.map((stage, idx) => {
                const isActive = idx === activeStageIndex;
                return (
                  <button
                    key={stage.step}
                    type="button"
                    data-stage-index={idx}
                    onClick={() => jumpToStage(idx)}
                    className={cn(
                      "w-full rounded-lg border p-6 text-left transition-colors",
                      isActive
                        ? "border-accent/60 bg-surface"
                        : "border-border bg-bg/60 hover:border-border/80 hover:bg-surface/40"
                    )}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-mono text-xs text-accent">
                        {stage.step} · {stage.badge}
                      </span>
                      <span className="font-mono text-[11px] text-muted">{stage.route}</span>
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-normal text-ink">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink/90">{stage.summary}</p>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{stage.detail}</p>
                  </button>
                );
              })}
            </div>

            {/* Right: Sticky Scroll-Synced Terminal Inspector */}
            <div className="lg:sticky lg:top-20 lg:col-span-6">
              <div className="overflow-hidden rounded-lg border border-border bg-surface">
                {/* ScrollTrigger progress bar */}
                <div className="h-0.5 w-full bg-border">
                  <div className="pipeline-progress-fill h-full w-full origin-left bg-accent" />
                </div>

                <div className="flex items-center justify-between border-b border-border bg-surface-2 px-4 py-3">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-accent">stage {currentStage.step}/05</span>
                    <span className="text-muted">—</span>
                    <span className="text-ink">{currentStage.title}</span>
                  </div>
                  <span className="font-mono text-[11px] text-muted">{currentStage.badge}</span>
                </div>

                <div ref={inspectorBodyRef} className="p-5 font-mono text-xs leading-6">
                  <p data-inspector-line className="text-ink">
                    {currentStage.command}
                  </p>
                  <div className="mt-4 space-y-2 border-l border-accent/40 pl-3">
                    {currentStage.output.map((line, i) => (
                      <p key={`${currentStage.step}-${i}`} data-inspector-line className="text-muted">
                        <span className="mr-2 text-accent">&gt;</span>
                        <span className={i === currentStage.output.length - 1 ? "text-success" : "text-ink/85"}>
                          {line}
                        </span>
                      </p>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                    <div className="flex gap-1.5">
                      {PIPELINE_STAGES.map((s, idx) => (
                        <button
                          key={s.step}
                          type="button"
                          onClick={() => jumpToStage(idx)}
                          aria-label={`Jump to stage ${s.step}`}
                          className={cn(
                            "h-1.5 rounded-full transition-all",
                            idx === activeStageIndex ? "w-6 bg-accent" : "w-2 bg-border hover:bg-muted"
                          )}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-muted">{currentStage.route}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scroll-Drawn Signal Flow SVG + Core Primitives */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs text-muted">
                <span className="text-accent">$</span> aegisnet topology --trace
              </p>
              <h2 className="mt-3 font-display text-4xl font-normal tracking-tight">
                Signal path &amp; primitives
              </h2>
            </div>
            <p className="max-w-md text-sm text-muted">
              Every request crosses middleware verification before touching the local JSON store or
              dispatching outbound alerts.
            </p>
          </div>

          {/* Animated SVG Flow Diagram */}
          <div className="flow-diagram mt-12 rounded-lg border border-border bg-surface p-6">
            <div className="grid grid-cols-2 items-center gap-4 md:grid-cols-7">
              <div className="flow-node rounded border border-border bg-bg p-3 text-center">
                <p className="font-mono text-[11px] text-muted">01</p>
                <p className="mt-1 font-mono text-xs text-ink">Client</p>
              </div>
              <div className="hidden justify-center md:flex">
                <svg className="h-6 w-full text-accent" viewBox="0 0 80 24" fill="none">
                  <path
                    className="flow-svg-path"
                    d="M2 12H72M64 5L73 12L64 19"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="flow-node rounded border border-border bg-bg p-3 text-center">
                <p className="font-mono text-[11px] text-muted">02</p>
                <p className="mt-1 font-mono text-xs text-ink">JWT + TOTP</p>
              </div>
              <div className="hidden justify-center md:flex">
                <svg className="h-6 w-full text-accent" viewBox="0 0 80 24" fill="none">
                  <path
                    className="flow-svg-path"
                    d="M2 12H72M64 5L73 12L64 19"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="flow-node rounded border border-border bg-bg p-3 text-center">
                <p className="font-mono text-[11px] text-muted">03</p>
                <p className="mt-1 font-mono text-xs text-ink">.data/store</p>
              </div>
              <div className="hidden justify-center md:flex">
                <svg className="h-6 w-full text-success" viewBox="0 0 80 24" fill="none">
                  <path
                    className="flow-svg-path"
                    d="M2 12H72M64 5L73 12L64 19"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="flow-node rounded border border-border bg-bg p-3 text-center col-span-2 md:col-span-1">
                <p className="font-mono text-[11px] text-muted">04</p>
                <p className="mt-1 font-mono text-xs text-success">Triage &amp; Mail</p>
              </div>
            </div>
          </div>

          {/* Hairline Primitives Grid (matches src/app/page.tsx) */}
          <div className="primitives-grid mt-10 grid gap-px border border-border bg-border md:grid-cols-3">
            {STACK_PRIMITIVES.map((item) => (
              <div key={item.name} className="primitive-cell bg-bg p-7">
                <p className="font-mono text-xs text-accent">{item.role}</p>
                <h3 className="mt-2 font-display text-xl font-normal text-ink">{item.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-20 text-center">
          <h2 className="font-display text-3xl font-normal tracking-tight sm:text-4xl">
            Ready to inspect live alerts?
          </h2>
          <p className="mt-3 text-sm text-muted">
            Create an account to enroll TOTP and test alert triage inside the console.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link
              href="/login"
              data-btn
              className="rounded-md bg-ink px-6 py-2.5 text-sm font-medium text-bg hover:opacity-90"
            >
              Sign in
            </Link>
            <Link
              href="/"
              data-btn
              className="rounded-md border border-border px-6 py-2.5 text-sm text-ink hover:bg-surface"
            >
              Overview
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-6 py-8 text-center text-xs text-muted">
        Aegisnet · Network defense console
      </footer>
    </div>
  );
}
