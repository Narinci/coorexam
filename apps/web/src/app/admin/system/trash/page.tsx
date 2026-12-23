"use client";

import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { Badge, Button, DataTable, PageHeader } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface TrashItem {
  id: string;
  kind: "Organization" | "Exam" | "Question";
  name: string;
  deletedAt: string;
}

export default function TrashBinPage() {
  const [items, setItems] = useState<TrashItem[]>([
    { id: "t1", kind: "Exam", name: "Q1 Onboarding Assessment", deletedAt: "2026-12-20 14:30 UTC" },
    { id: "t2", kind: "Question", name: "Explain ACID isolation levels", deletedAt: "2026-12-21 09:15 UTC" },
  ]);

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <AdminShell section="system">
      <PageHeader
        title="Trash Bin"
        description="Restore soft-deleted records or permanently purge them from storage."
      />

      <DataTable
        headers={["Type", "Item", "Deleted at", "Actions"]}
        empty="Trash bin is empty."
        rows={items.map((item) => [
          <Badge key={`${item.id}-k`} tone="warn">{item.kind}</Badge>,
          item.name,
          <span key={`${item.id}-d`} className="font-mono text-xs text-ink-muted">{item.deletedAt}</span>,
          <div key={`${item.id}-a`} className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => removeItem(item.id)}>
              <RotateCcw className="h-3.5 w-3.5" />
              Restore
            </Button>
            <Button size="sm" variant="danger" onClick={() => removeItem(item.id)}>
              <Trash2 className="h-3.5 w-3.5" />
              Purge
            </Button>
          </div>,
        ])}
      />
    </AdminShell>
  );
}
