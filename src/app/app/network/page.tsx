export const dynamic = "force-dynamic";

import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getNodes } from "@/lib/store";

export default function NetworkPage() {
  const nodes = getNodes();
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Network nodes" subtitle="Live telemetry measured from this host and process" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {nodes.map((n) => (
            <div key={n.id} className="rounded-md border border-border bg-surface-2 p-4">
              <div className="flex items-center justify-between">
                <p className="font-display font-semibold">{n.name}</p>
                <Badge
                  tone={n.status === "healthy" ? "success" : n.status === "degraded" ? "warning" : "danger"}
                >
                  {n.status}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted">{n.region} · {n.ip}</p>
              <div className="mt-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Load</span>
                  <span>{n.load}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-border">
                  <div
                    className={`h-1.5 rounded-full ${n.load > 80 ? "bg-danger" : n.load > 60 ? "bg-warning" : "bg-accent"}`}
                    style={{ width: `${n.load}%` }}
                  />
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-muted">Latency</span>
                  <span>{n.latency} ms</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
