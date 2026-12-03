import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  delta,
  tone = "accent",
}: {
  label: string;
  value: number | string;
  delta?: string;
  tone?: "accent" | "danger" | "warning" | "success" | "info";
}) {
  const toneClass =
    tone === "danger"
      ? "text-danger"
      : tone === "warning"
        ? "text-warning"
        : tone === "success"
          ? "text-success"
          : tone === "info"
            ? "text-info"
            : "text-accent";
  return (
    <Card className="relative overflow-hidden">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 font-display text-3xl font-bold ${toneClass}`}>
        {typeof value === "number" ? formatNumber(value) : value}
      </p>
      {delta && <p className="mt-1 text-xs text-muted">{delta}</p>}
    </Card>
  );
}
