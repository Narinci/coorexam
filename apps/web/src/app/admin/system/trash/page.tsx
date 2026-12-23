"use client";

import { useState } from "react";
import { Clock, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import { canPurgeNow, computeScheduledPurgeAt, formatTimeRemaining } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, PageHeader, Panel, Select } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface TrashItem {
  id: string;
  kind: "Company" | "Exam" | "Question";
  name: string;
  candidateRecords: number;
  deletedAt: Date;
  scheduledPurgeAt: Date;
}

const NOW = new Date("2026-12-24T12:00:00Z");

export default function TrashBinPage() {
  const [retentionHours, setRetentionHours] = useState(24);
  const [items, setItems] = useState<TrashItem[]>([
    {
      id: "t1",
      kind: "Exam",
      name: "Q4 Backend Certification",
      candidateRecords: 48,
      deletedAt: new Date("2026-12-24T06:00:00Z"),
      scheduledPurgeAt: computeScheduledPurgeAt(new Date("2026-12-24T06:00:00Z"), 24),
    },
    {
      id: "t2",
      kind: "Exam",
      name: "Legacy Onboarding Test",
      candidateRecords: 12,
      deletedAt: new Date("2026-12-22T09:00:00Z"),
      scheduledPurgeAt: computeScheduledPurgeAt(new Date("2026-12-22T09:00:00Z"), 24),
    },
  ]);

  function updateRetentionPolicy(hours: number) {
    setRetentionHours(hours);
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        scheduledPurgeAt: computeScheduledPurgeAt(item.deletedAt, hours),
      })),
    );
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <AdminShell section="system">
      <PageHeader title="Trash bin" />

      <Panel className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div>
            <div className="text-sm font-bold text-ink">Scheduled deletion cooling period</div>
            <div className="text-xs font-medium text-ink-muted">
              Exams or companies with candidate results wait in Trash Bin before permanent deletion. Super Admin can adjust this delay.
            </div>
          </div>
        </div>
        <div className="w-52 shrink-0">
          <Field label="Deletion delay">
            <Select
              value={String(retentionHours)}
              onChange={(e) => updateRetentionPolicy(Number(e.target.value))}
            >
              <option value="24">24 hours (1 day)</option>
              <option value="48">48 hours (2 days)</option>
              <option value="72">72 hours (3 days)</option>
            </Select>
          </Field>
        </div>
      </Panel>

      <DataTable
        headers={["Type", "Item", "Candidate records", "Purge countdown", "Actions"]}
        empty="Trash bin is empty."
        rows={items.map((item) => {
          const ready = canPurgeNow(item.scheduledPurgeAt, NOW);
          return [
            <Badge key={`${item.id}-k`} tone="warn">{item.kind}</Badge>,
            item.name,
            <span key={`${item.id}-c`} className="font-mono text-xs font-bold">{item.candidateRecords}</span>,
            <Badge key={`${item.id}-t`} tone={ready ? "danger" : "neutral"}>
              <Clock className="h-3 w-3" />
              {formatTimeRemaining(item.scheduledPurgeAt, NOW)}
            </Badge>,
            <div key={`${item.id}-a`} className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => removeItem(item.id)}>
                <RotateCcw className="h-3.5 w-3.5" />
                Restore
              </Button>
              <Button size="sm" variant="danger" disabled={!ready} onClick={() => removeItem(item.id)}>
                <Trash2 className="h-3.5 w-3.5" />
                Purge
              </Button>
            </div>,
          ];
        })}
      />
    </AdminShell>
  );
}
