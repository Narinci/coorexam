import Link from "next/link";
import { ShieldCheck, Trash2, Users } from "lucide-react";
import { Button, PageHeader, Panel, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

export default function SystemAdminPage() {
  return (
    <AdminShell section="system">
      <PageHeader
        title="System operations"
        description="Oversee administrators, cross-organization exams, and soft-deleted records."
      />

      <StatStrip
        items={[
          { label: "Active admins", value: 6, detail: "System and corporate" },
          { label: "Live exams", value: 2, detail: "Currently running" },
          { label: "Open reports", value: 1, detail: "Flagged questions" },
          { label: "Trash bin", value: 3, detail: "Restorable items" },
        ]}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Panel className="flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <Users className="h-5 w-5 text-accent" />
              <h2 className="text-lg font-bold tracking-tight">Administrators</h2>
            </div>
            <p className="text-sm font-medium text-ink-muted">
              Create System Admins and Corporate Admins, assign organizations, and revoke compromised sessions.
            </p>
          </div>
          <div>
            <Link href="/admin/system/users">
              <Button variant="secondary">Manage administrators</Button>
            </Link>
          </div>
        </Panel>

        <Panel className="flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <Trash2 className="h-5 w-5 text-accent" />
              <h2 className="text-lg font-bold tracking-tight">Trash Bin</h2>
            </div>
            <p className="text-sm font-medium text-ink-muted">
              Restore accidentally deleted organizations, exams, and questions, or permanently purge old records.
            </p>
          </div>
          <div>
            <Link href="/admin/system/trash">
              <Button variant="secondary">Open trash bin</Button>
            </Link>
          </div>
        </Panel>
      </div>

      <Panel className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-status-live" />
          <div>
            <div className="text-sm font-bold text-ink">Audit trail active</div>
            <div className="text-xs font-medium text-ink-muted">
              Grade overrides, time extensions, forced submissions, and permanent purges are logged in UTC.
            </div>
          </div>
        </div>
      </Panel>
    </AdminShell>
  );
}
