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
      <div className="rounded-[var(--radius-lg)] border border-dashed border-border-strong py-12 text-center text-sm font-medium text-ink-muted">
        {empty}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-border bg-surface-subtle">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-4 py-3 text-xs font-bold text-ink-muted">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-surface">
          {rows.map((cells, rowIndex) => (
            <tr key={rowIndex} className="hover:bg-surface-subtle/60">
              {cells.map((cell, cellIndex) => (
                <td key={cellIndex} className={cn("px-4 py-3 font-medium text-ink", cellIndex === 0 && "font-bold")}>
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
