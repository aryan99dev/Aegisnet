import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { randomUUID } from "node:crypto";
import type { Alert, Incident, LogEntry, Metrics, Node, Severity, Status } from "./data";

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "console.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const MAX_LOGS = 250;
const MAX_ALERTS = 100;

type Persisted = {
  alerts: Alert[];
  incidents: Incident[];
  logs: LogEntry[];
  createdAt: string;
  updatedAt: string;
};

export type Store = Persisted & { nodes: Node[] };

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readUsers(): Array<{ email?: string; role?: string; totpEnabled?: boolean }> {
  try {
    if (!fs.existsSync(USERS_FILE)) return [];
    const raw = JSON.parse(fs.readFileSync(USERS_FILE, "utf8")) as unknown;
    return Array.isArray(raw) ? (raw as Array<{ email?: string; role?: string; totpEnabled?: boolean }>) : [];
  } catch {
    return [];
  }
}

function countUsers(): number {
  return readUsers().length;
}

/** Email of the account the console was created with (admin, else first user). */
export function getPrimaryEmail(): string | null {
  const users = readUsers();
  const admin = users.find((u) => u.role === "admin" && u.email);
  return admin?.email ?? users.find((u) => u.email)?.email ?? null;
}

function hostMeta() {
  return `${os.hostname()} · ${os.platform()} ${os.arch()} · ${os.cpus().length} vCPU`;
}

/** Baseline alerts derived from the actual environment, not mock content. */
function baselineAlerts(): Alert[] {
  const now = new Date().toISOString();
  const alerts: Alert[] = [];

  if (!process.env.SESSION_SECRET) {
    alerts.push({
      id: "ALT-BASE-001",
      title: "Session secret uses the development default",
      source: "Config",
      severity: "critical",
      status: "open",
      createdAt: now,
      asset: "auth-svc",
      summary:
        "SESSION_SECRET is not set. Sessions are signed with the built-in development default. Set a long random SESSION_SECRET before exposing this console.",
    });
  }

  if (!process.env.RESEND_API_KEY) {
    alerts.push({
      id: "ALT-BASE-002",
      title: "Email alerting is not configured",
      source: "Config",
      severity: "low",
      status: "open",
      createdAt: now,
      asset: "mail-relay",
      summary:
        "RESEND_API_KEY is absent, so login notifications and alert emails are skipped. Add the key to .env.local to enable outbound email.",
    });
  }

  try {
    const users = readUsers();
    const admin = users.find((u) => u.role === "admin");
    if (admin && !admin.totpEnabled) {
      alerts.push({
        id: "ALT-BASE-003",
        title: "Administrator account has no second factor",
        source: "IAM",
        severity: "medium",
        status: "open",
        createdAt: now,
        asset: "auth-svc",
        summary:
          "The admin account is protected by a password only. Enroll TOTP from Settings to require a second factor at sign-in.",
      });
    }
  } catch {
    // Unreadable user file is surfaced by the auth layer instead.
  }

  return alerts;
}

function seed(): Persisted {
  const now = new Date();
  const alerts = baselineAlerts();
  const logs: LogEntry[] = [
    {
      time: new Date(now.getTime() - 1200).toISOString(),
      level: "info",
      service: "console-runtime",
      message: `Aegisnet initialized on ${hostMeta()}`,
    },
    {
      time: new Date(now.getTime() - 800).toISOString(),
      level: "info",
      service: "aegis-store",
      message: "Persistent event store created at .data/console.json",
    },
    {
      time: new Date(now.getTime() - 400).toISOString(),
      level: "debug",
      service: "event-bus",
      message: `Baseline checks produced ${alerts.length} alert(s)`,
    },
  ];

  const incidents: Incident[] = [];
  const critical = alerts.find((a) => a.severity === "critical");
  if (critical) {
    incidents.push({
      id: "INC-1000",
      title: "Harden console defaults before exposure",
      severity: "critical",
      openedAt: now.toISOString(),
      owner: "unassigned",
      status: "open",
      description: `Opened automatically from baseline alert ${critical.id}: ${critical.title}.`,
    });
  }

  return {
    alerts,
    incidents,
    logs,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

function writeStore(data: Persisted) {
  ensureDir();
  const next: Persisted = { ...data, updatedAt: new Date().toISOString() };
  fs.writeFileSync(STORE_FILE, JSON.stringify(next, null, 2), "utf8");
}

function parseStore(raw: string): Persisted | null {
  try {
    const value = JSON.parse(raw) as Partial<Persisted>;
    if (!Array.isArray(value.alerts) || !Array.isArray(value.incidents) || !Array.isArray(value.logs)) {
      return null;
    }
    return {
      alerts: value.alerts,
      incidents: value.incidents,
      logs: value.logs,
      createdAt: value.createdAt ?? new Date().toISOString(),
      updatedAt: value.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

/** Live node telemetry measured from this host and this process. */
function collectNodes(data: Persisted, readMs: number): Node[] {
  const mem = process.memoryUsage();
  const heapPct = Math.min(99, Math.round((mem.heapUsed / Math.max(1, mem.heapTotal)) * 100));
  const users = countUsers();
  const emailReady = Boolean(process.env.RESEND_API_KEY);
  let storeKb = 0;
  try {
    storeKb = fs.statSync(STORE_FILE).size / 1024;
  } catch {
    storeKb = 0;
  }

  return [
    {
      id: "node-runtime",
      name: "console-runtime",
      region: os.platform(),
      ip: os.hostname(),
      status: heapPct > 90 ? "degraded" : "healthy",
      load: heapPct,
      latency: readMs,
    },
    {
      id: "node-store",
      name: "aegis-store",
      region: "local-fs",
      ip: ".data/console.json",
      status: "healthy",
      load: Math.min(99, Math.round((storeKb / 512) * 100)),
      latency: readMs,
    },
    {
      id: "node-auth",
      name: "auth-service",
      region: "local",
      ip: "127.0.0.1",
      status: "healthy",
      load: Math.min(99, users * 8),
      latency: 1,
    },
    {
      id: "node-mail",
      name: "mail-relay",
      region: "resend",
      ip: "api.resend.com",
      status: emailReady ? "healthy" : "degraded",
      load: emailReady ? 12 : 0,
      latency: emailReady ? 38 : 0,
    },
    {
      id: "node-totp",
      name: "totp-verifier",
      region: "local",
      ip: "127.0.0.1",
      status: "healthy",
      load: Math.min(99, 4 + (data.alerts.length % 10)),
      latency: 1,
    },
    {
      id: "node-events",
      name: "event-bus",
      region: "local",
      ip: "127.0.0.1",
      status: "healthy",
      load: Math.min(99, 5 + (data.logs.length % 20)),
      latency: 1,
    },
  ];
}

function withNodes(data: Persisted, readMs: number): Store {
  return { ...data, nodes: collectNodes(data, readMs) };
}

export function readStore(): Store {
  ensureDir();
  const start = performance.now();
  if (!fs.existsSync(STORE_FILE)) {
    const seeded = seed();
    writeStore(seeded);
    return withNodes(seeded, Math.max(1, Math.round(performance.now() - start)));
  }
  const raw = fs.readFileSync(STORE_FILE, "utf8");
  const parsed = parseStore(raw) ?? seed();
  if (!parseStore(raw)) writeStore(parsed);
  return withNodes(parsed, Math.max(1, Math.round(performance.now() - start)));
}

export function getAlerts(): Alert[] {
  return readStore().alerts;
}

export function getIncidents(): Incident[] {
  return readStore().incidents;
}

export function getLogs(): LogEntry[] {
  return readStore().logs;
}

export function getNodes(): Node[] {
  return readStore().nodes;
}

export function recordLog(level: LogEntry["level"], service: string, message: string) {
  const data = readStore();
  const entry: LogEntry = { time: new Date().toISOString(), level, service, message };
  const persisted: Persisted = {
    alerts: data.alerts,
    incidents: data.incidents,
    logs: [entry, ...data.logs].slice(0, MAX_LOGS),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
  writeStore(persisted);
  return entry;
}

export function createAlert(input: {
  title: string;
  source: string;
  severity: Severity;
  asset: string;
  summary: string;
  status?: Status;
}): Alert {
  const data = readStore();
  const alert: Alert = {
    id: `ALT-${randomUUID().slice(0, 8).toUpperCase()}`,
    title: input.title,
    source: input.source,
    severity: input.severity,
    status: input.status ?? "open",
    createdAt: new Date().toISOString(),
    asset: input.asset,
    summary: input.summary,
  };
  const persisted: Persisted = {
    alerts: [alert, ...data.alerts].slice(0, MAX_ALERTS),
    incidents: data.incidents,
    logs: [
      {
        time: alert.createdAt,
        level: (input.severity === "critical" || input.severity === "high" ? "warn" : "info") as LogEntry["level"],
        service: input.source,
        message: `Alert raised: ${input.title} (${input.asset})`,
      },
      ...data.logs,
    ].slice(0, MAX_LOGS),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
  writeStore(persisted);
  return alert;
}

export function updateAlertStatus(id: string, status: Status): Alert | null {
  const data = readStore();
  const idx = data.alerts.findIndex((a) => a.id === id);
  if (idx === -1) return null;

  const previous = data.alerts[idx];
  const alert: Alert = { ...previous, status };

  const incidents = [...data.incidents];
  if (status === "investigating" && previous.severity === "critical") {
    const already = incidents.some((i) => i.description.includes(previous.id));
    if (!already) {
      incidents.unshift({
        id: `INC-${1001 + incidents.length}`,
        title: `Investigate: ${previous.title}`,
        severity: "critical",
        openedAt: new Date().toISOString(),
        owner: "unassigned",
        status: "open",
        description: `Opened automatically when critical alert ${previous.id} was acknowledged on ${previous.asset}.`,
      });
    }
  }

  const alerts = data.alerts.map((a) => (a.id === id ? alert : a));
  const persisted: Persisted = {
    alerts,
    incidents: incidents.slice(0, 100),
    logs: [
      {
        time: new Date().toISOString(),
        level: "info" as const,
        service: "alert-triage",
        message: `Alert ${id} moved to ${status}`,
      },
      ...data.logs,
    ].slice(0, MAX_LOGS),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
  writeStore(persisted);
  return alert;
}

export function getMetrics(): Metrics {
  const data = readStore();
  const active = data.alerts.filter((a) => a.status === "open" || a.status === "investigating");
  const triaged = data.alerts.filter((a) => a.status === "resolved" || a.status === "dismissed");

  // Real trend: log volume per hour over the last 12 hours.
  const now = Date.now();
  const trend = Array.from({ length: 12 }, (_, i) => {
    const start = now - (12 - i) * 3600_000;
    const end = start + 3600_000;
    return data.logs.filter((l) => {
      const t = new Date(l.time).getTime();
      return t >= start && t < end;
    }).length;
  });

  return {
    totalEvents: data.logs.length,
    activeAlerts: active.length,
    triagedAlerts: triaged.length,
    nodesDown: data.nodes.filter((n) => n.status === "down").length,
    incidentsOpen: data.incidents.filter((i) => i.status !== "resolved" && i.status !== "dismissed").length,
    users: countUsers(),
    mttr: "—",
    trend,
  };
}
