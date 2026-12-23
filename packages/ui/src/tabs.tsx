"use client";

import type { ReactNode } from "react";
import { cn } from "./utils";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export function Tabs({
  items,
  active,
  onChange,
  children,
}: {
  items: TabItem[];
  active: string;
  onChange: (id: string) => void;
  children?: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <div className="flex gap-1 overflow-x-auto border-b border-border" role="tablist">
        {items.map((item) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(item.id)}
              className={cn(
                "relative flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-bold transition-colors cursor-pointer",
                selected ? "text-ink" : "text-ink-muted hover:text-ink",
              )}
            >
              <span>{item.label}</span>
              {typeof item.count === "number" ? (
                <span className="rounded-[var(--radius-sm)] bg-surface-subtle px-1.5 py-0.5 font-mono text-xs font-bold text-ink-muted">
                  {item.count}
                </span>
              ) : null}
              {selected ? <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" /> : null}
            </button>
          );
        })}
      </div>
      {children}
    </div>
  );
}
