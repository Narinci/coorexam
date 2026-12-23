"use client";

import { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import type { AuditSeverity } from "@coreexam/shared";
import { Badge, Button, DataTable, Input, Modal, PageHeader, Select, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface AuditEntry {
  id: string;
  createdAt: string;
  actorEmail: string;
  actorRole: string;
  severity: AuditSeverity;
  action: string;
  targetType: string;
  targetId: string;
  ipAddress: string;
  country: string | null;
  deviceType: string;
  os: string;
  browser: string;
  userAgent: string;
  entryHash: string;
}

const severityTone: Record<AuditSeverity, "neutral" | "warn" | "danger"> = {
  info: "neutral",
  warning: "warn",
  critical: "danger",
};

export default function SecurityLogsPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [roleFilter, setRoleFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<AuditEntry | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/audit-logs")
      .then((res) => (res.ok ? res.json() : { logs: [] }))
      .then((data: { logs?: AuditEntry[] }) => {
        if (active && Array.isArray(data.logs)) setLogs(data.logs);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filtered = logs.filter((entry) => {
    if (roleFilter !== "all" && entry.actorRole !== roleFilter) return false;
    if (severityFilter !== "all" && entry.severity !== severityFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.ipAddress.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.os.toLowerCase().includes(q) ||
        entry.browser.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <AdminShell section="super">
      <PageHeader
        title="Security logs"
        actions={
          <Badge tone="dark">
            <Lock className="h-3 w-3" />
            Append-only
          </Badge>
        }
      />

      <StatStrip
        items={[
          { label: "Total events", value: logs.length },
          { label: "Critical", value: logs.filter((l) => l.severity === "critical").length },
          { label: "Warnings", value: logs.filter((l) => l.severity === "warning").length },
          { label: "Unique IPs", value: new Set(logs.map((l) => l.ipAddress)).size },
        ]}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Input
          className="max-w-xs rounded-full"
          placeholder="Filter by IP, email, action, OS..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select className="w-44 rounded-full" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="all">All roles</option>
          <option value="superadmin">Super Admin</option>
          <option value="system_admin">System Admin</option>
          <option value="company_admin">Company Manager</option>
          <option value="candidate">Candidate</option>
        </Select>
        <Select className="w-40 rounded-full" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="all">All severities</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
        </Select>
      </div>

      <DataTable
        headers={["Time (UTC)", "Severity", "Actor", "Action", "IP / Country", "Device", ""]}
        empty="No security events recorded yet."
        rows={filtered.map((entry) => [
          <span key={`${entry.id}-t`} className="font-mono text-xs text-ink-muted">{entry.createdAt}</span>,
          <Badge key={`${entry.id}-s`} tone={severityTone[entry.severity]}>{entry.severity}</Badge>,
          <div key={`${entry.id}-a`} className="space-y-0.5">
            <div className="text-xs font-bold text-ink">{entry.actorEmail}</div>
            <div className="text-[11px] font-medium text-ink-muted">{entry.actorRole}</div>
          </div>,
          <div key={`${entry.id}-act`} className="space-y-0.5">
            <div className="font-mono text-xs font-bold text-ink">{entry.action}</div>
            <div className="font-mono text-[11px] text-ink-muted">{entry.targetType}/{entry.targetId}</div>
          </div>,
          <span key={`${entry.id}-ip`} className="font-mono text-xs text-ink">
            {entry.ipAddress}{entry.country ? ` (${entry.country})` : ""}
          </span>,
          <span key={`${entry.id}-d`} className="text-xs font-medium text-ink-muted">
            {entry.deviceType} / {entry.os} / {entry.browser}
          </span>,
          <Button key={`${entry.id}-v`} size="sm" variant="secondary" onClick={() => setSelected(entry)}>
            Inspect
          </Button>,
        ])}
      />

      <Modal open={Boolean(selected)} title="Event record" onClose={() => setSelected(null)}>
        {selected ? (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-surface-subtle p-4">
              <div>
                <div className="font-bold text-ink-muted">Actor</div>
                <div className="mt-0.5 font-bold text-ink">{selected.actorEmail} ({selected.actorRole})</div>
              </div>
              <div>
                <div className="font-bold text-ink-muted">IP / Country</div>
                <div className="mt-0.5 font-mono font-bold text-ink">
                  {selected.ipAddress}{selected.country ? ` (${selected.country})` : ""}
                </div>
              </div>
              <div>
                <div className="font-bold text-ink-muted">Action</div>
                <div className="mt-0.5 font-mono font-bold text-ink">{selected.action}</div>
              </div>
              <div>
                <div className="font-bold text-ink-muted">Device</div>
                <div className="mt-0.5 font-bold text-ink">{selected.deviceType} / {selected.os} / {selected.browser}</div>
              </div>
            </div>
            <div>
              <div className="font-bold text-ink-muted">User-Agent</div>
              <div className="mt-1 break-all rounded-xl bg-surface-subtle p-3 font-mono text-[11px] text-ink">
                {selected.userAgent}
              </div>
            </div>
            <div>
              <div className="font-bold text-ink-muted">SHA-256 Chain Hash</div>
              <div className="mt-1 break-all rounded-xl bg-surface-subtle p-3 font-mono text-[11px] text-ink">
                {selected.entryHash}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </AdminShell>
  );
}
