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
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h1 className="truncate text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">{title}</h1>
        {description ? <p className="max-w-2xl text-sm font-medium text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn(
        "rounded-[var(--radius-lg)] border border-border/70 bg-surface p-4 shadow-[var(--shadow-card)] sm:p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function StatStrip({ items }: { items: Array<{ label: string; value: string | number; detail?: string }> }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="min-w-0 rounded-[var(--radius-lg)] border border-border/70 bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5"
        >
          <div className="truncate text-xs font-bold text-ink-muted">{item.label}</div>
          <div className="mt-2 truncate font-mono text-2xl font-bold tracking-tight text-ink tabular-nums sm:text-3xl">
            {item.value}
          </div>
          {item.detail ? <div className="mt-1 truncate text-xs font-medium text-ink-muted">{item.detail}</div> : null}
        </div>
      ))}
    </div>
  );
}
