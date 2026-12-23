"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, StatStrip } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface OrgRow {
  id: string;
  name: string;
  slug: string;
  admins: number;
  exams: number;
  status: "Active" | "Suspended";
}

export default function SuperAdminPage() {
  const [orgs, setOrgs] = useState<OrgRow[]>([
    { id: "1", name: "Narinci Academy", slug: "narinci-academy", admins: 4, exams: 12, status: "Active" },
    { id: "2", name: "Caspian Tech Corp", slug: "caspian-tech", admins: 2, exams: 6, status: "Active" },
  ]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    setOrgs((prev) => [
      { id: crypto.randomUUID(), name: name.trim(), slug: slug.trim().toLowerCase(), admins: 0, exams: 0, status: "Active" },
      ...prev,
    ]);
    setName("");
    setSlug("");
    setOpen(false);
  }

  return (
    <AdminShell section="super">
      <PageHeader
        title="Organizations"
        description="Manage tenant companies, branded login slugs, and platform capacity."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            New organization
          </Button>
        }
      />

      <StatStrip
        items={[
          { label: "Organizations", value: orgs.length, detail: "Active tenants" },
          { label: "Total exams", value: orgs.reduce((s, o) => s + o.exams, 0), detail: "Across all tenants" },
          { label: "Administrators", value: orgs.reduce((s, o) => s + o.admins, 0), detail: "System and company" },
          { label: "Trash items", value: 0, detail: "Pending purge" },
        ]}
      />

      <DataTable
        headers={["Organization", "Login URL", "Admins", "Exams", "Status"]}
        empty="No organizations created yet."
        rows={orgs.map((org) => [
          org.name,
          <span key={org.id} className="font-mono text-xs text-ink-muted">/login/{org.slug}</span>,
          org.admins,
          org.exams,
          <Badge key={`${org.id}-s`} tone={org.status === "Active" ? "live" : "danger"}>{org.status}</Badge>,
        ])}
      />

      <Modal open={open} title="Create organization" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Organization name">
            <Input
              required
              placeholder="Acme University"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
              }}
            />
          </Field>
          <Field label="Login slug" hint="Used for branded login at /login/[slug]">
            <Input required placeholder="acme-university" value={slug} onChange={(e) => setSlug(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create organization</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
