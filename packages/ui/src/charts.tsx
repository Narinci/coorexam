"use client";

import { useState, type ReactNode } from "react";
import { cn } from "./utils";

export interface LollipopPoint {
  label: string;
  shortLabel: string;
  value: number;
  displayValue: string;
}

export function LollipopChart({
  title,
  subtitle,
  headline,
  headlineNote,
  points,
  icon,
  rightSlot,
}: {
  title: string;
  subtitle: string;
  headline: string;
  headlineNote: string;
  points: LollipopPoint[];
  icon?: ReactNode;
  rightSlot?: ReactNode;
}) {
  const [selected, setSelected] = useState(() => {
    let maxIdx = 0;
    for (let i = 1; i < points.length; i++) {
      if (points[i].value > points[maxIdx].value) maxIdx = i;
    }
    return maxIdx;
  });

  const maxVal = Math.max(...points.map((p) => p.value), 1);

  return (
    <section className="overflow-hidden rounded-[var(--radius-lg)] border border-border/70 bg-surface p-6 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            {icon ? (
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-surface-subtle text-ink">
                {icon}
              </div>
            ) : null}
            <h2 className="text-2xl font-bold tracking-[-0.03em] text-ink">{title}</h2>
          </div>
          <p className="max-w-md text-xs font-medium leading-relaxed text-ink-muted">{subtitle}</p>
        </div>
        {rightSlot}
      </div>

      <div className="mt-6 grid grid-cols-1 items-end gap-6 sm:grid-cols-12">
        <div className="space-y-1.5 sm:col-span-4">
          <div className="text-4xl font-bold tracking-[-0.04em] text-ink tabular-nums">{headline}</div>
          <p className="text-xs font-medium leading-relaxed text-ink-muted">{headlineNote}</p>
        </div>

        <div className="sm:col-span-8">
          <div className="flex h-48 items-end justify-between gap-2 pt-8">
            {points.map((point, index) => {
              const active = index === selected;
              const pct = Math.max(18, Math.round((point.value / maxVal) * 100));
              return (
                <button
                  key={point.label}
                  type="button"
                  onClick={() => setSelected(index)}
                  className="group flex flex-1 flex-col items-center gap-3 cursor-pointer"
                >
                  <div className="relative flex h-36 w-full items-end justify-center">
                    {active ? (
                      <div
                        className="absolute inset-x-1 bottom-0 rounded-t-full bg-gradient-to-b from-canvas/90 to-transparent"
                        style={{ height: `${pct}%` }}
                      />
                    ) : null}
                    <div
                      className="relative flex flex-col items-center transition-all"
                      style={{ height: `${pct}%` }}
                    >
                      {active ? (
                        <span className="absolute -top-8 whitespace-nowrap rounded-full bg-ink px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                          {point.displayValue}
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "h-2.5 w-2.5 shrink-0 rounded-full transition-transform group-hover:scale-125",
                          active ? "bg-accent ring-4 ring-accent/20" : "bg-chart-node",
                        )}
                      />
                      <span className="w-px flex-1 bg-border-strong" />
                    </div>
                  </div>
                  <span
                    className={cn(
                      "flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-[11px] font-bold transition-colors",
                      active ? "bg-ink text-white" : "bg-canvas text-ink-muted group-hover:text-ink",
                    )}
                  >
                    {point.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export interface ProgressSegment {
  label: string;
  value: number;
  bars: number;
  tone: "muted" | "accent" | "dark";
}

const barColors: Record<ProgressSegment["tone"], string> = {
  muted: "bg-border-strong",
  accent: "bg-accent",
  dark: "bg-ink",
};

export function SegmentedProgress({
  title,
  rightLabel,
  segments,
}: {
  title: string;
  rightLabel?: string;
  segments: ProgressSegment[];
}) {
  return (
    <section className="overflow-hidden rounded-[var(--radius-lg)] border border-border/70 bg-surface p-6 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">{title}</h2>
        {rightLabel ? <span className="text-xs font-bold text-ink-muted">{rightLabel}</span> : null}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className="min-w-0 space-y-3 border-t border-border pt-3 first:border-t-0 first:pt-0 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0 sm:first:border-l-0 sm:first:pl-0"
          >
            <div>
              <div className="text-xs font-medium text-ink-muted">{seg.label}</div>
              <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-ink tabular-nums">{seg.value}</div>
            </div>
            <div className="flex items-end gap-1 overflow-hidden">
              {Array.from({ length: seg.bars }).map((_, i) => (
                <span key={i} className={cn("h-7 w-0.5 shrink-0 rounded-full", barColors[seg.tone])} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
