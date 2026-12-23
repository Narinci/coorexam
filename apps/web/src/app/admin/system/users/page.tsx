"use client";

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, Select } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface AdminRow {
  id: string;
  fullName: string;
  email: string;
  role: "system_admin" | "company_admin";
  organization: string;
}

export default function SystemUsersPage() {
  const [users, setUsers] = useState<AdminRow[]>([
    { id: "1", fullName: "Leyla Mammadova", email: "leyla@narinci.io", role: "system_admin", organization: "Platform" },
    { id: "2", fullName: "Rashad Aliyev", email: "rashad@caspian.tech", role: "company_admin", organization: "Caspian Tech Corp" },
  ]);
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"system_admin" | "company_admin">("company_admin");
  const [organization, setOrganization] = useState("Narinci Academy");

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    setUsers((prev) => [
      { id: crypto.randomUUID(), fullName, email, role, organization: role === "system_admin" ? "Platform" : organization },
      ...prev,
    ]);
    setFullName("");
    setEmail("");
    setOpen(false);
  }

  return (
    <AdminShell section="system">
      <PageHeader
        title="Administrators"
        description="Provision System Admins and organization-scoped Corporate Admins."
        actions={
          <Button onClick={() => setOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Add administrator
          </Button>
        }
      />

      <DataTable
        headers={["Name", "Email", "Role", "Organization"]}
        empty="No administrators found."
        rows={users.map((u) => [
          u.fullName,
          <span key={u.id} className="font-mono text-xs text-ink-muted">{u.email}</span>,
          <Badge key={`${u.id}-r`} tone={u.role === "system_admin" ? "accent" : "neutral"}>
            {u.role === "system_admin" ? "System Admin" : "Corporate Admin"}
          </Badge>,
          u.organization,
        ])}
      />

      <Modal open={open} title="Add administrator" onClose={() => setOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-4">
          <Field label="Full name">
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aysel Hasanova" />
          </Field>
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="aysel@org.com" />
          </Field>
          <Field label="Role">
            <Select value={role} onChange={(e) => setRole(e.target.value as "system_admin" | "company_admin")}>
              <option value="company_admin">Corporate Admin</option>
              <option value="system_admin">System Admin</option>
            </Select>
          </Field>
          {role === "company_admin" ? (
            <Field label="Organization">
              <Input required value={organization} onChange={(e) => setOrganization(e.target.value)} />
            </Field>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create administrator</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
