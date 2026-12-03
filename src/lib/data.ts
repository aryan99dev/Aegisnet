export type Severity = "critical" | "high" | "medium" | "low";
export type Status = "open" | "investigating" | "resolved" | "dismissed";

export type Alert = {
  id: string;
  title: string;
  source: string;
  severity: Severity;
  status: Status;
  createdAt: string;
  asset: string;
  summary: string;
};

export type Node = {
  id: string;
  name: string;
  region: string;
  ip: string;
  status: "healthy" | "degraded" | "down";
  load: number;
  latency: number;
};

export type Incident = {
  id: string;
  title: string;
  severity: Severity;
  openedAt: string;
  owner: string;
  status: Status;
  description: string;
};

export type LogEntry = {
  time: string;
  level: "info" | "warn" | "error" | "debug";
  service: string;
  message: string;
};

export type Metrics = {
  totalEvents: number;
  activeAlerts: number;
  triagedAlerts: number;
  nodesDown: number;
  incidentsOpen: number;
  users: number;
  mttr: string;
  trend: number[];
};
