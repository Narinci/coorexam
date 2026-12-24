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
      <div className="max-w-full overflow-x-auto">
        <div
          className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-surface p-1.5 shadow-[var(--shadow-card)]"
          role="tablist"
        >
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
                "flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-all cursor-pointer",
                selected ? "bg-ink text-white" : "text-ink-muted hover:bg-canvas hover:text-ink",
              )}
            >
              <span>{item.label}</span>
              {typeof item.count === "number" ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-mono text-[11px] font-bold",
                    selected ? "bg-white/20 text-white" : "bg-canvas text-ink-muted",
                  )}
                >
                  {item.count}
                </span>
              ) : null}
            </button>
          );
        })}
        </div>
      </div>
      {children}
    </div>
  );
}
