"use client";

import { useState } from "react";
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
  target: string;
  ipAddress: string;
  country: string;
  deviceType: string;
  os: string;
  browser: string;
  userAgent: string;
  entryHash: string;
}

const LOG_ENTRIES: AuditEntry[] = [
  {
    id: "log-1",
    createdAt: "2026-12-24 00:48:12 UTC",
    actorEmail: "owner@narinci.io",
    actorRole: "superadmin",
    severity: "critical",
    action: "company.delete",
    target: "company/old-tenant",
    ipAddress: "185.40.32.19",
    country: "AZ",
    deviceType: "Desktop",
    os: "Windows",
    browser: "Chrome",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0",
    entryHash: "9f3c2a1b8e7d4f6a0c1e2b3d4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a",
  },
  {
    id: "log-2",
    createdAt: "2026-12-24 00:42:05 UTC",
    actorEmail: "owner@narinci.io",
    actorRole: "superadmin",
    severity: "critical",
    action: "auth.login_failed",
    target: "user/owner@narinci.io",
    ipAddress: "91.214.124.88",
    country: "NL",
    deviceType: "Desktop",
    os: "Linux",
    browser: "Firefox",
    userAgent: "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Firefox/132.0",
    entryHash: "7a1d5e9c3b2a1f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e",
  },
  {
    id: "log-3",
    createdAt: "2026-12-24 00:31:44 UTC",
    actorEmail: "leyla@narinci.io",
    actorRole: "system_admin",
    severity: "info",
    action: "exam.create",
    target: "exam/exam-backend-2026",
    ipAddress: "85.132.44.102",
    country: "AZ",
    deviceType: "Desktop",
    os: "macOS",
    browser: "Chrome",
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) Chrome/131.0.0.0",
    entryHash: "4c8e1b2d3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c",
  },
  {
    id: "log-4",
    createdAt: "2026-12-24 00:25:19 UTC",
    actorEmail: "rashad@caspian.tech",
    actorRole: "company_admin",
    severity: "warning",
    action: "grade.override",
    target: "session/sess-demo-1",
    ipAddress: "212.47.140.15",
    country: "AZ",
    deviceType: "Desktop",
    os: "Windows",
    browser: "Edge",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/131.0.0.0",
    entryHash: "2b4d6f8a0c2e4a6c8e0a2c4e6a8c0e2a4c6e8a0c2e4a6c8e0a2c4e6a8c0e2a4c",
  },
  {
    id: "log-5",
    createdAt: "2026-12-24 00:19:03 UTC",
    actorEmail: "nigar@caspian.tech",
    actorRole: "candidate",
    severity: "warning",
    action: "session.focus_violation",
    target: "session/sess-demo-1",
    ipAddress: "37.26.58.114",
    country: "AZ",
    deviceType: "Desktop App",
    os: "Windows",
    browser: "Coorexam Desktop",
    userAgent: "CoorexamDesktop/0.1.0 (Windows NT 10.0; Win64; x64)",
    entryHash: "1a3c5e7a9c1e3a5c7e9a1c3e5a7c9e1a3c5e7a9c1e3a5c7e9a1c3e5a7c9e1a3c",
  },
];

const severityTone: Record<AuditSeverity, "neutral" | "warn" | "danger"> = {
  info: "neutral",
  warning: "warn",
  critical: "danger",
};

export default function SecurityLogsPage() {
  const [roleFilter, setRoleFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<AuditEntry | null>(null);

  const filtered = LOG_ENTRIES.filter((entry) => {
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
          { label: "Total events", value: LOG_ENTRIES.length },
          { label: "Critical", value: LOG_ENTRIES.filter((l) => l.severity === "critical").length },
          { label: "Warnings", value: LOG_ENTRIES.filter((l) => l.severity === "warning").length },
          { label: "Unique IPs", value: new Set(LOG_ENTRIES.map((l) => l.ipAddress)).size },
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
        empty="No matching events."
        rows={filtered.map((entry) => [
          <span key={`${entry.id}-t`} className="font-mono text-xs text-ink-muted">{entry.createdAt}</span>,
          <Badge key={`${entry.id}-s`} tone={severityTone[entry.severity]}>{entry.severity}</Badge>,
          <div key={`${entry.id}-a`} className="space-y-0.5">
            <div className="text-xs font-bold text-ink">{entry.actorEmail}</div>
            <div className="text-[11px] font-medium text-ink-muted">{entry.actorRole}</div>
          </div>,
          <div key={`${entry.id}-act`} className="space-y-0.5">
            <div className="font-mono text-xs font-bold text-ink">{entry.action}</div>
            <div className="font-mono text-[11px] text-ink-muted">{entry.target}</div>
          </div>,
          <span key={`${entry.id}-ip`} className="font-mono text-xs text-ink">
            {entry.ipAddress} ({entry.country})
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
                <div className="mt-0.5 font-mono font-bold text-ink">{selected.ipAddress} ({selected.country})</div>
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
