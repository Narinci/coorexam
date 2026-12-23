import type { ReactNode } from "react";
import { cn } from "./utils";

type Tone = "dark" | "neutral" | "live" | "warn" | "danger" | "accent";

const tones: Record<Tone, string> = {
  dark: "bg-ink text-white border-transparent",
  neutral: "bg-canvas text-ink-muted border-transparent",
  live: "bg-status-live-bg text-status-live border-status-live/20",
  warn: "bg-status-warn-bg text-status-warn border-status-warn/20",
  danger: "bg-status-danger-bg text-status-danger border-status-danger/20",
  accent: "bg-accent text-accent-ink border-transparent",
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-tight",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
