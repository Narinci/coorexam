"use client";

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { canCreateUserWithRole, type Role } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, PageHeader, Select } from "@coreexam/ui";
import { useAdminUser } from "@/components/admin-shell";
import { setCachedValue, useCachedFetch } from "@/lib/client-cache";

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
  const adminUser = useAdminUser();
  const myRole: Role = adminUser?.role ?? "system_admin";
  const { data: usersData, setData: setUsersData } = useCachedFetch<{ users: UserRow[] }>(
    "/api/admin/users",
    { users: [] },
  );
  const { data: companiesData } = useCachedFetch<{ companies: CompanyOption[] }>(
    "/api/admin/companies",
    { companies: [] },
  );
  const users = usersData.users.filter((u) => u.role !== "candidate");
  const companies = companiesData.companies;
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("company_admin");
  const [companyId, setCompanyId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const effectiveCompanyId = companyId || companies[0]?.id || "";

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
        companyId: role === "company_admin" ? effectiveCompanyId || null : null,
      }),
    });
    const data = (await res.json()) as { user?: UserRow; error?: string };
    if (!res.ok || !data.user) {
      setError(data.error ?? "Failed to create administrator");
      return;
    }
    const next = { users: [data.user, ...usersData.users] };
    setCachedValue("/api/admin/users", next);
    setUsersData(next);
    setFullName("");
    setEmail("");
    setPassword("");
    setOpen(false);
  }

  return (
    <>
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
              <Select required value={effectiveCompanyId} onChange={(e) => setCompanyId(e.target.value)}>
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
    </>
  );
}
