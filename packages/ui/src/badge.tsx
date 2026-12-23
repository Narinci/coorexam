import type { ReactNode } from "react";
import { cn } from "./utils";

type Tone = "neutral" | "live" | "warn" | "danger" | "accent";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-subtle text-ink border-border",
  live: "bg-status-live-bg text-status-live border-status-live/20",
  warn: "bg-status-warn-bg text-status-warn border-status-warn/20",
  danger: "bg-status-danger-bg text-status-danger border-status-danger/20",
  accent: "bg-accent/10 text-accent border-accent/25",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-bold",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
