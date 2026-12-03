import { Badge } from "@/components/ui/badge";
import type { Severity } from "@/lib/utils";

const toneMap: Record<Severity, "danger" | "warning" | "info" | "success"> = {
  critical: "danger",
  high: "warning",
  medium: "info",
  low: "success",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <Badge tone={toneMap[severity]}>{severity}</Badge>;
}
