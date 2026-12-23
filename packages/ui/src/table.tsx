import type { ReactNode } from "react";
import { cn } from "./utils";

export function DataTable({
  headers,
  rows,
  empty,
}: {
  headers: string[];
  rows: ReactNode[][];
  empty: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface py-12 text-center text-sm font-medium text-ink-muted">
        {empty}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border/70 bg-surface shadow-[var(--shadow-card)]">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-border bg-surface-subtle/70">
          <tr>
            {headers.map((header, idx) => (
              <th key={`${header}-${idx}`} className="whitespace-nowrap px-5 py-3.5 text-xs font-bold text-ink-muted">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-surface">
          {rows.map((cells, rowIndex) => (
            <tr key={rowIndex} className="transition-colors hover:bg-surface-subtle/60">
              {cells.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={cn(
                    "px-5 py-4 align-middle font-medium text-ink",
                    cellIndex === 0 && "font-bold",
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
