import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "accent" | "danger" | "warning" | "success" | "info" | "muted";

const tones: Record<Tone, string> = {
  accent: "bg-accent-soft text-accent border-accent/30",
  danger: "bg-danger/10 text-danger border-danger/30",
  warning: "bg-warning/10 text-warning border-warning/30",
  success: "bg-success/10 text-success border-success/30",
  info: "bg-info/10 text-info border-info/30",
  muted: "bg-surface-2 text-muted border-border",
};

export function Badge({ tone = "muted", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
