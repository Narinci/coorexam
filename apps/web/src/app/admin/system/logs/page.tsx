"use client";

import { useState, type FormEvent } from "react";
import { Ban, Lock, Plus, ShieldOff } from "lucide-react";
import type { AuditSeverity } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, Select, Tabs } from "@coreexam/ui";
import { setCachedValue, useCachedFetch } from "@/lib/client-cache";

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

interface BlockRule {
  id: string;
  type: "ip" | "email";
  value: string;
  reason: string;
  createdAt: string;
}

const severityTone: Record<AuditSeverity, "neutral" | "warn" | "danger"> = {
  info: "neutral",
  warning: "warn",
  critical: "danger",
};

function formatIp(ip: string, country: string | null): string {
  const clean = ip === "::1" || ip === "::ffff:127.0.0.1" ? "127.0.0.1 (localhost)" : ip;
  return country ? `${clean} (${country})` : clean;
}

export default function SecurityLogsPage() {
  const [tab, setTab] = useState("events");
  const { data: logsData, refresh: refreshLogs } = useCachedFetch<{ logs: AuditEntry[] }>(
    "/api/admin/audit-logs",
    { logs: [] },
  );
  const {
    data: rulesData,
    setData: setRulesData,
    refresh: refreshRules,
  } = useCachedFetch<{ rules: BlockRule[] }>("/api/admin/blocklist", { rules: [] });
  const logs = logsData.logs;
  const rules = rulesData.rules;
  const [roleFilter, setRoleFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [ruleType, setRuleType] = useState<"ip" | "email">("ip");
  const [ruleValue, setRuleValue] = useState("");
  const [ruleReason, setRuleReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  async function refreshAll() {
    await Promise.all([refreshLogs(), refreshRules()]);
  }

  async function blockTarget(type: "ip" | "email", rawValue: string, reason = "Blocked from security logs") {
    const value = rawValue === "::1" || rawValue === "::ffff:127.0.0.1" ? "127.0.0.1" : rawValue;
    const res = await fetch("/api/admin/blocklist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, value, reason }),
    });
    if (res.ok) {
      setNotice(`Blocked ${type}: ${value}`);
      await refreshAll();
    }
  }

  async function unblockTarget(id: string) {
    const res = await fetch(`/api/admin/blocklist?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      const next = { rules: rules.filter((r) => r.id !== id) };
      setCachedValue("/api/admin/blocklist", next);
      setRulesData(next);
    }
  }

  async function handleManualBlock(event: FormEvent) {
    event.preventDefault();
    if (!ruleValue.trim()) return;
    await blockTarget(ruleType, ruleValue.trim(), ruleReason.trim() || "Blocked by administrator");
    setRuleValue("");
    setRuleReason("");
    setAddOpen(false);
  }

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
    <>
      <PageHeader
        title="Security logs"
        actions={
          <>
            <Badge tone="dark">
              <Lock className="h-3 w-3" />
              Append-only
            </Badge>
            <Button variant="danger" size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Block IP / User
            </Button>
          </>
        }
      />

      {notice ? (
        <div className="rounded-2xl border border-status-danger/30 bg-status-danger-bg px-4 py-3 text-xs font-bold text-status-danger">
          {notice}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-border/80 bg-surface px-5 py-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">Events</span>
          <span className="font-mono font-bold text-ink">{logs.length}</span>
        </div>
        <div className="h-3.5 w-px bg-border" />
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">Critical</span>
          <span className="font-mono font-bold text-status-danger">
            {logs.filter((l) => l.severity === "critical").length}
          </span>
        </div>
        <div className="h-3.5 w-px bg-border" />
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">Blocked rules</span>
          <span className="font-mono font-bold text-ink">{rules.length}</span>
        </div>
        <div className="h-3.5 w-px bg-border" />
        <div className="flex items-center gap-2">
          <span className="text-ink-muted">Unique IPs</span>
          <span className="font-mono font-bold text-ink">{new Set(logs.map((l) => l.ipAddress)).size}</span>
        </div>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "events", label: "Events", count: logs.length },
          { id: "blocklist", label: "Blocklist", count: rules.length },
        ]}
      >
        {tab === "events" ? (
          <div className="space-y-4">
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
              headers={["Time (UTC)", "Severity", "Actor", "Action", "IP / Country", "Device", "Actions"]}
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
                  {formatIp(entry.ipAddress, entry.country)}
                </span>,
                <span key={`${entry.id}-d`} className="text-xs font-medium text-ink-muted">
                  {entry.deviceType} / {entry.os} / {entry.browser}
                </span>,
                <div key={`${entry.id}-v`} className="flex items-center gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => setSelected(entry)}>
                    Inspect
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => blockTarget("ip", entry.ipAddress)}>
                    <Ban className="h-3.5 w-3.5" />
                    Block IP
                  </Button>
                </div>,
              ])}
            />
          </div>
        ) : null}

        {tab === "blocklist" ? (
          <DataTable
            headers={["Type", "Blocked IP / Email", "Reason", "Action"]}
            empty="No blocked IPs or users."
            rows={rules.map((rule) => [
              <Badge key={`${rule.id}-t`} tone="danger">{rule.type.toUpperCase()}</Badge>,
              <span key={`${rule.id}-v`} className="font-mono text-xs font-bold text-ink">{rule.value}</span>,
              rule.reason,
              <Button key={`${rule.id}-u`} size="sm" variant="secondary" onClick={() => unblockTarget(rule.id)}>
                <ShieldOff className="h-3.5 w-3.5" />
                Unblock
              </Button>,
            ])}
          />
        ) : null}
      </Tabs>

      <Modal open={Boolean(selected)} title="Event record" onClose={() => setSelected(null)}>
        {selected ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-surface-subtle p-4">
              <div>
                <div className="font-bold text-ink-muted">Actor</div>
                <div className="mt-0.5 font-bold text-ink">{selected.actorEmail} ({selected.actorRole})</div>
              </div>
              <div>
                <div className="font-bold text-ink-muted">IP / Country</div>
                <div className="mt-0.5 font-mono font-bold text-ink">{formatIp(selected.ipAddress, selected.country)}</div>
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
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  void blockTarget("ip", selected.ipAddress);
                  setSelected(null);
                }}
              >
                <Ban className="h-3.5 w-3.5" />
                Block IP
              </Button>
              {selected.actorEmail && selected.actorEmail !== "unknown" ? (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    void blockTarget("email", selected.actorEmail);
                    setSelected(null);
                  }}
                >
                  <Ban className="h-3.5 w-3.5" />
                  Block user
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={addOpen} title="Add to blocklist" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleManualBlock} className="space-y-4">
          <Field label="Target type">
            <Select value={ruleType} onChange={(e) => setRuleType(e.target.value as "ip" | "email")}>
              <option value="ip">IP address</option>
              <option value="email">User email</option>
            </Select>
          </Field>
          <Field label={ruleType === "ip" ? "IP address" : "Email address"}>
            <Input
              required
              placeholder={ruleType === "ip" ? "185.40.32.19" : "user@company.com"}
              value={ruleValue}
              onChange={(e) => setRuleValue(e.target.value)}
            />
          </Field>
          <Field label="Reason">
            <Input placeholder="Suspicious login attempts" value={ruleReason} onChange={(e) => setRuleReason(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger">Block</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
