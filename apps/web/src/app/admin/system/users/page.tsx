"use client";

import { useEffect, useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { canCreateUserWithRole, type Role } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, Select } from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface UserRow {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  companyId: string | null;
}

interface CompanyOption {
  id: string;
  name: string;
}

export default function SystemUsersPage() {
  const [myRole, setMyRole] = useState<Role>("system_admin");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("company_admin");
  const [companyId, setCompanyId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: { role: Role } } | null) => {
        if (data?.user?.role) setMyRole(data.user.role);
      })
      .catch(() => {});

    fetch("/api/admin/users")
      .then((res) => (res.ok ? res.json() : { users: [] }))
      .then((data: { users?: UserRow[] }) => {
        if (Array.isArray(data.users)) {
          setUsers(data.users.filter((u) => u.role !== "candidate"));
        }
      })
      .catch(() => {});

    fetch("/api/admin/companies")
      .then((res) => (res.ok ? res.json() : { companies: [] }))
      .then((data: { companies?: CompanyOption[] }) => {
        if (Array.isArray(data.companies)) {
          setCompanies(data.companies);
          if (data.companies[0]) setCompanyId(data.companies[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const allowedRoles: Role[] = (["system_admin", "company_admin"] as const).filter((target) =>
    canCreateUserWithRole(myRole, target),
  );

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        companyId: role === "company_admin" ? companyId || null : null,
      }),
    });
    const data = (await res.json()) as { user?: UserRow; error?: string };
    if (!res.ok || !data.user) {
      setError(data.error ?? "Failed to create administrator");
      return;
    }
    setUsers((prev) => [data.user!, ...prev]);
    setFullName("");
    setEmail("");
    setPassword("");
    setOpen(false);
  }

  return (
    <AdminShell section={myRole === "superadmin" ? "super" : "system"}>
      <PageHeader
        title="Administrators"
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Add administrator
          </Button>
        }
      />

      <DataTable
        headers={["Name", "Email", "Role"]}
        empty="No administrators found."
        rows={users.map((u) => [
          u.fullName,
          <span key={u.id} className="font-mono text-xs text-ink-muted">{u.email}</span>,
          <Badge
            key={`${u.id}-r`}
            tone={u.role === "superadmin" ? "dark" : u.role === "system_admin" ? "accent" : "live"}
          >
            {u.role === "superadmin" ? "Super Admin" : u.role === "system_admin" ? "System Admin" : "Company Manager"}
          </Badge>,
        ])}
      />

      <Modal open={open} title="Add administrator" onClose={() => setOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-4">
          <Field label="Full name">
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password (min 8 chars)">
            <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Role">
            <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {allowedRoles.map((r) => (
                <option key={r} value={r}>
                  {r === "system_admin" ? "System Admin" : "Company Manager"}
                </option>
              ))}
            </Select>
          </Field>
          {role === "company_admin" ? (
            <Field label="Company">
              <Select required value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                {companies.length === 0 ? <option value="">Create a company first</option> : null}
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
          ) : null}
          {error ? <div className="text-xs font-bold text-status-danger">{error}</div> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
