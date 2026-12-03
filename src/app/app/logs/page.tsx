"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { LogEntry } from "@/lib/data";

const levels = ["all", "info", "warn", "error", "debug"] as const;

export default function LogsPage() {
  const [level, setLevel] = useState<(typeof levels)[number]>("all");
  const [logs, setLogs] = useState<LogEntry[] | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => {
      fetch("/api/logs")
        .then((r) => r.json())
        .then((data: { logs?: LogEntry[] }) => {
          if (alive) setLogs(data.logs ?? []);
        })
        .catch(() => {
          if (alive) setLogs([]);
        });
    };
    load();
    const timer = setInterval(load, 10_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const filtered = useMemo(
    () => (level === "all" ? logs ?? [] : (logs ?? []).filter((l) => l.level === level)),
    [level, logs],
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Service logs" subtitle="Audit events recorded in .data/console.json · refreshing every 10s" />
        <div className="mb-4 flex flex-wrap gap-2">
          {levels.map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={`rounded-md border px-3 py-1.5 text-sm capitalize ${
                level === l ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-ink"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th className="py-2 pr-4 font-medium">Time</th>
                <th className="py-2 pr-4 font-medium">Level</th>
                <th className="py-2 pr-4 font-medium">Service</th>
                <th className="py-2 font-medium">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((l, i) => (
                <tr key={`${l.time}-${i}`}>
                  <td className="py-2 pr-4 text-muted">{new Date(l.time).toLocaleTimeString()}</td>
                  <td className="py-2 pr-4">
                    <Badge
                      tone={l.level === "error" ? "danger" : l.level === "warn" ? "warning" : l.level === "debug" ? "muted" : "info"}
                    >
                      {l.level}
                    </Badge>
                  </td>
                  <td className="py-2 pr-4 text-muted">{l.service}</td>
                  <td className="py-2">{l.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs === null && (
            <p className="py-8 text-center font-mono text-xs text-muted">
              <span className="text-accent">$</span> tail -f .data/console.json<span className="terminal-caret" />
            </p>
          )}
          {logs !== null && filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted">No events at this level.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
