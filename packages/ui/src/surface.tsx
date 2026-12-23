import type { ReactNode } from "react";
import { cn } from "./utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">{title}</h1>
        {description ? <p className="max-w-2xl text-sm font-medium text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </header>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn(
        "rounded-[var(--radius-lg)] border border-border/70 bg-surface p-6 shadow-[var(--shadow-card)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function StatStrip({ items }: { items: Array<{ label: string; value: string | number; detail?: string }> }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-[var(--radius-lg)] border border-border/70 bg-surface p-5 shadow-[var(--shadow-card)]"
        >
          <div className="text-xs font-bold text-ink-muted">{item.label}</div>
          <div className="mt-2 font-mono text-3xl font-bold tracking-tight text-ink tabular-nums">{item.value}</div>
          {item.detail ? <div className="mt-1 text-xs font-medium text-ink-muted">{item.detail}</div> : null}
        </div>
      ))}
    </div>
  );
}
