"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { SeverityBadge } from "@/components/severity-badge";
import { Badge } from "@/components/ui/badge";
import type { Alert, Severity } from "@/lib/data";
import { relativeTime } from "@/lib/utils";

const severities: (Severity | "all")[] = ["all", "critical", "high", "medium", "low"];

export default function ThreatsPage() {
  const [sev, setSev] = useState<Severity | "all">("all");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Alert[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/alerts")
      .then((r) => r.json())
      .then((data: { alerts?: Alert[] }) => {
        if (alive) setItems(data.alerts ?? []);
      })
      .catch(() => {
        if (alive) setItems([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return (items ?? []).filter((a) => {
      if (sev !== "all" && a.severity !== sev) return false;
      if (q && !`${a.title} ${a.asset} ${a.source}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [sev, q, items]);

  async function act(id: string, action: string) {
    setBusy(id);
    try {
      const res = await fetch(`/api/alerts/${id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => (prev ?? []).map((a) => (a.id === id ? { ...a, status: data.alert.status } : a)));
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Threat alerts"
          subtitle={items === null ? "probing event store…" : `${filtered.length} of ${items.length} alerts`}
        />
        <div className="mb-4 flex flex-wrap gap-2">
          {severities.map((s) => (
            <button
              key={s}
              onClick={() => setSev(s)}
              className={`rounded-md border px-3 py-1.5 text-xs capitalize transition-colors ${
                sev === s ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search alerts..."
            className="ml-auto rounded-md border border-border bg-surface-2 px-3 py-1.5 text-sm text-ink outline-none focus:border-accent"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted">
                <th className="py-2 pr-4 font-medium">Alert</th>
                <th className="py-2 pr-4 font-medium">Asset</th>
                <th className="py-2 pr-4 font-medium">Source</th>
                <th className="py-2 pr-4 font-medium">Severity</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">When</th>
                <th className="py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-surface-2/50">
                  <td className="py-3 pr-4">
                    <p className="font-medium">{a.title}</p>
                    <p className="text-xs text-muted">{a.id}</p>
                  </td>
                  <td className="py-3 pr-4 text-muted">{a.asset}</td>
                  <td className="py-3 pr-4 text-muted">{a.source}</td>
                  <td className="py-3 pr-4">
                    <SeverityBadge severity={a.severity} />
                  </td>
                  <td className="py-3 pr-4">
                    <Badge tone={a.status === "open" ? "danger" : a.status === "investigating" ? "warning" : a.status === "resolved" ? "success" : "muted"}>
                      {a.status}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4 text-muted">{relativeTime(a.createdAt)}</td>
                  <td className="py-3">
                    <div className="flex gap-1">
                      <button
                        onClick={() => act(a.id, "acknowledge")}
                        disabled={busy === a.id}
                        className="rounded border border-border px-2 py-0.5 text-xs text-muted hover:text-ink disabled:opacity-50"
                      >
                        Ack
                      </button>
                      <button
                        onClick={() => act(a.id, "resolve")}
                        disabled={busy === a.id}
                        className="rounded border border-border px-2 py-0.5 text-xs text-muted hover:text-success disabled:opacity-50"
                      >
                        Resolve
                      </button>
                      <button
                        onClick={() => act(a.id, "dismiss")}
                        disabled={busy === a.id}
                        className="rounded border border-border px-2 py-0.5 text-xs text-muted hover:text-danger disabled:opacity-50"
                      >
                        Dismiss
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items === null && (
            <p className="py-8 text-center font-mono text-xs text-muted">
              <span className="text-accent">$</span> fetch /api/alerts<span className="terminal-caret" />
            </p>
          )}
          {items !== null && filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted">No alerts match your filters.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
