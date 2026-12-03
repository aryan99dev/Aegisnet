import Link from "next/link";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardHeader } from "@/components/ui/card";
import { SeverityBadge } from "@/components/severity-badge";
import { Sparkline } from "@/components/sparkline";
import { getAlerts, getIncidents, getMetrics, getNodes } from "@/lib/store";
import { relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function OverviewPage() {
  const metrics = getMetrics();
  const alerts = getAlerts();
  const incidents = getIncidents();
  const nodes = getNodes();

  return (
    <div className="space-y-10">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div><KpiCard label="Events logged" value={metrics.totalEvents} delta={`${metrics.users} account(s)`} /></div>
        <div><KpiCard label="Active alerts" value={metrics.activeAlerts} delta={`${metrics.triagedAlerts} triaged`} tone="warning" /></div>
        <div><KpiCard label="Nodes down" value={metrics.nodesDown} delta="live telemetry" tone="danger" /></div>
        <div><KpiCard label="Open incidents" value={metrics.incidentsOpen} delta="MTTR —" tone="info" /></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader title="Event volume" subtitle="Audit events per hour over the last 12 hours" />
            <div className="flex items-end justify-between">
              <Sparkline values={metrics.trend} />
              <div className="text-right">
                <p className="font-display text-2xl font-normal text-accent">{metrics.totalEvents}</p>
                <p className="text-xs text-muted">events recorded</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-border pt-4 text-sm">
              <div>
                <p className="text-muted">Accounts</p>
                <p className="mt-1 font-medium">{metrics.users}</p>
              </div>
              <div>
                <p className="text-muted">Triaged</p>
                <p className="mt-1 font-medium">{metrics.triagedAlerts}</p>
              </div>
              <div>
                <p className="text-muted">Store</p>
                <p className="mt-1 font-medium">.data/console.json</p>
              </div>
            </div>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader title="Node status" subtitle="Measured from this host" action={<Link href="/app/network" className="text-xs text-muted hover:text-ink">View all</Link>} />
            <ul className="space-y-3">
              {nodes.slice(0, 5).map((n) => (
                <li key={n.id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{n.name}</p>
                    <p className="text-xs text-muted">{n.region}</p>
                  </div>
                  <span className={n.status === "healthy" ? "text-success" : n.status === "degraded" ? "text-warning" : "text-danger"}>
                    {n.status}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <Card>
            <CardHeader title="Recent alerts" subtitle="Latest detections" action={<Link href="/app/threats" className="text-xs text-muted hover:text-ink">View all</Link>} />
            <ul className="divide-y divide-border">
              {alerts.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.title}</p>
                    <p className="text-xs text-muted">
                      {a.asset} · {a.source} · {relativeTime(a.createdAt)}
                    </p>
                  </div>
                  <SeverityBadge severity={a.severity} />
                </li>
              ))}
              {alerts.length === 0 && <li className="py-6 text-center text-sm text-muted">No alerts raised.</li>}
            </ul>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader title="Open incidents" subtitle="Active investigations" action={<Link href="/app/incidents" className="text-xs text-muted hover:text-ink">View all</Link>} />
            <ul className="space-y-3">
              {incidents.map((inc) => (
                <li key={inc.id} className="rounded-md border border-border bg-surface-2 p-3">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{inc.title}</p>
                    <SeverityBadge severity={inc.severity} />
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {inc.id} · {inc.owner} · {relativeTime(inc.openedAt)}
                  </p>
                </li>
              ))}
              {incidents.length === 0 && <li className="py-6 text-center text-sm text-muted">No incidents open.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
