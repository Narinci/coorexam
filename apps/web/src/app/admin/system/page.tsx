import Link from "next/link";
import { Building2, FilePlus2, ShieldCheck, Trash2, Users } from "lucide-react";
import { Button, PageHeader, Panel, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

export default function SystemAdminPage() {
  return (
    <AdminShell section="system">
      <PageHeader
        title="System operations"
        description="Create companies, build and manage exams, provision Company Managers and Candidates, and manage the trash bin."
        actions={
          <Link href="/admin/exams/new">
            <Button variant="primary">
              <FilePlus2 className="h-4 w-4" />
              Create exam
            </Button>
          </Link>
        }
      />

      <StatStrip
        items={[
          { label: "Companies", value: 2, detail: "Managed tenants" },
          { label: "Live exams", value: 2, detail: "Currently running" },
          { label: "Company Managers", value: 6, detail: "Can be provisioned here" },
          { label: "Trash bin", value: 2, detail: "Restorable items" },
        ]}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Panel className="flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <Building2 className="h-5 w-5 text-accent" />
              <h2 className="text-lg font-bold tracking-tight">Companies & Exams</h2>
            </div>
            <p className="text-sm font-medium text-ink-muted">
              Build detailed scheduled exams with shuffle, kiosk lock, and custom company windows.
            </p>
          </div>
          <Link href="/admin/exams/new">
            <Button variant="dark" size="sm">Open exam builder</Button>
          </Link>
        </Panel>

        <Panel className="flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <Users className="h-5 w-5 text-accent" />
              <h2 className="text-lg font-bold tracking-tight">Managers & Candidates</h2>
            </div>
            <p className="text-sm font-medium text-ink-muted">
              Create Company Managers and Candidates. Only the unique Super Admin can create System Admins.
            </p>
          </div>
          <Link href="/admin/system/users">
            <Button variant="secondary" size="sm">Manage users</Button>
          </Link>
        </Panel>

        <Panel className="flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-ink">
              <Trash2 className="h-5 w-5 text-accent" />
              <h2 className="text-lg font-bold tracking-tight">Trash Bin</h2>
            </div>
            <p className="text-sm font-medium text-ink-muted">
              Restore soft-deleted companies, exams, and questions before permanent removal.
            </p>
          </div>
          <Link href="/admin/system/trash">
            <Button variant="secondary" size="sm">Open trash bin</Button>
          </Link>
        </Panel>
      </div>

      <Panel className="flex items-center gap-3">
        <ShieldCheck className="h-5 w-5 text-status-live" />
        <div>
          <div className="text-sm font-bold text-ink">Strict role hierarchy enforced</div>
          <div className="text-xs font-medium text-ink-muted">
            System Admins cannot create or elevate to System Admin or Super Admin.
          </div>
        </div>
      </Panel>
    </AdminShell>
  );
}
