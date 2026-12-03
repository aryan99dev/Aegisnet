export const dynamic = "force-dynamic";

import { Card, CardHeader } from "@/components/ui/card";
import { SeverityBadge } from "@/components/severity-badge";
import { Badge } from "@/components/ui/badge";
import { getIncidents } from "@/lib/store";
import { relativeTime } from "@/lib/utils";

export default function IncidentsPage() {
  const incidents = getIncidents();
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Incidents" subtitle={`${incidents.length} tracked investigation(s)`} />
        <ul className="space-y-4">
          {incidents.map((inc) => (
            <li key={inc.id} className="rounded-md border border-border bg-surface-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display font-semibold">{inc.title}</p>
                  <p className="text-xs text-muted">
                    {inc.id} · opened {relativeTime(inc.openedAt)} · owner {inc.owner}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={inc.severity} />
                  <Badge tone={inc.status === "resolved" ? "success" : inc.status === "investigating" ? "warning" : "muted"}>
                    {inc.status}
                  </Badge>
                </div>
              </div>
              <p className="mt-3 text-sm text-muted">{inc.description}</p>
            </li>
          ))}
          {incidents.length === 0 && (
            <li className="py-8 text-center text-sm text-muted">No incidents recorded.</li>
          )}
        </ul>
      </Card>
    </div>
  );
}
