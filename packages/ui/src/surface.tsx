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
    <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-[-0.03em] text-ink">{title}</h1>
        {description ? <p className="max-w-2xl text-sm font-medium text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-[var(--radius-lg)] border border-border bg-surface p-5", className)}>
      {children}
    </section>
  );
}

export function StatStrip({ items }: { items: Array<{ label: string; value: string | number; detail?: string }> }) {
  return (
    <div className="grid grid-cols-2 divide-y divide-border border-y border-border sm:grid-cols-4 sm:divide-x sm:divide-y-0">
      {items.map((item) => (
        <div key={item.label} className="px-4 py-4 first:pl-0">
          <div className="text-xs font-bold text-ink-muted">{item.label}</div>
          <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-ink tabular-nums">{item.value}</div>
          {item.detail ? <div className="mt-0.5 text-xs font-medium text-ink-muted">{item.detail}</div> : null}
        </div>
      ))}
    </div>
  );
}
