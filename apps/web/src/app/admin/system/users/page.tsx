"use client";

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { canCreateUserWithRole, type Role } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, Select } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface UserRow {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  organization: string;
}

export default function SystemUsersPage() {
  const [actingAs, setActingAs] = useState<"superadmin" | "system_admin">("superadmin");
  const [users, setUsers] = useState<UserRow[]>([
    { id: "0", fullName: "Platform Owner", email: "owner@narinci.io", role: "superadmin", organization: "Platform (Unique)" },
    { id: "1", fullName: "Leyla Mammadova", email: "leyla@narinci.io", role: "system_admin", organization: "Platform" },
    { id: "2", fullName: "Rashad Aliyev", email: "rashad@caspian.tech", role: "company_admin", organization: "Caspian Tech Corp" },
    { id: "3", fullName: "Nigar Aliyeva", email: "nigar@caspian.tech", role: "candidate", organization: "Caspian Tech Corp" },
  ]);
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("company_admin");
  const [organization, setOrganization] = useState("Narinci Academy");

  const allowedRoles: Role[] = (["system_admin", "company_admin", "candidate"] as const).filter((target) =>
    canCreateUserWithRole(actingAs, target),
  );

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!canCreateUserWithRole(actingAs, role)) return;
    setUsers((prev) => [
      { id: crypto.randomUUID(), fullName, email, role, organization: role === "system_admin" ? "Platform" : organization },
      ...prev,
    ]);
    setFullName("");
    setEmail("");
    setOpen(false);
  }

  return (
    <AdminShell section={actingAs === "superadmin" ? "super" : "system"}>
      <PageHeader
        title="Users & roles"
        description="Super Admin is unique (only one exists). System Admins can create Company Managers and Candidates only."
        actions={
          <>
            <Select
              aria-label="Preview permission level"
              className="w-48 rounded-full"
              value={actingAs}
              onChange={(e) => {
                const next = e.target.value as "superadmin" | "system_admin";
                setActingAs(next);
                if (!canCreateUserWithRole(next, role)) setRole("company_admin");
              }}
            >
              <option value="superadmin">View as Super Admin</option>
              <option value="system_admin">View as System Admin</option>
            </Select>
            <Button variant="primary" onClick={() => setOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Add user
            </Button>
          </>
        }
      />

      <DataTable
        headers={["Name", "Email", "Role", "Company"]}
        empty="No users found."
        rows={users.map((u) => [
          u.fullName,
          <span key={u.id} className="font-mono text-xs text-ink-muted">{u.email}</span>,
          <Badge
            key={`${u.id}-r`}
            tone={u.role === "superadmin" ? "dark" : u.role === "system_admin" ? "accent" : u.role === "company_admin" ? "live" : "neutral"}
          >
            {u.role === "superadmin"
              ? "Super Admin (Unique)"
              : u.role === "system_admin"
                ? "System Admin"
                : u.role === "company_admin"
                  ? "Company Manager"
                  : "Candidate"}
          </Badge>,
          u.organization,
        ])}
      />

      <Modal open={open} title="Create user" onClose={() => setOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-4">
          <Field label="Full name">
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aysel Hasanova" />
          </Field>
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="aysel@org.com" />
          </Field>
          <Field
            label="Role"
            hint={
              actingAs === "superadmin"
                ? "Super Admin cannot be duplicated — only one Super Admin exists."
                : "System Admins can only create Company Managers and Candidates."
            }
          >
            <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {allowedRoles.map((r) => (
                <option key={r} value={r}>
                  {r === "system_admin" ? "System Admin" : r === "company_admin" ? "Company Manager" : "Candidate"}
                </option>
              ))}
            </Select>
          </Field>
          {role !== "system_admin" ? (
            <Field label="Company">
              <Input required value={organization} onChange={(e) => setOrganization(e.target.value)} />
            </Field>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create user</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
