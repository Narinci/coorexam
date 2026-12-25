"use client";

import { useState, type FormEvent } from "react";
import { Crown, Shield, UserPlus } from "lucide-react";
import { canCreateUserWithRole, type Role } from "@coreexam/shared";
import { Badge, Button, Field, Input, Modal, PageHeader, Select } from "@coreexam/ui";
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

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
  const admins = usersData.users.filter((u) => u.role !== "candidate");
  const companies = companiesData.companies;
  const companyById = new Map(companies.map((c) => [c.id, c.name]));

  const superAdmins = admins.filter((u) => u.role === "superadmin");
  const systemAdmins = admins.filter((u) => u.role === "system_admin");
  const companyManagers = admins.filter((u) => u.role === "company_admin");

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
        description={`${admins.length} active staff ${admins.length === 1 ? "account" : "accounts"} across platform and companies`}
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Add administrator
          </Button>
        }
      />

      {superAdmins.map((u) => (
        <section
          key={u.id}
          className="flex flex-col gap-4 rounded-3xl bg-ink p-6 text-white sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-sm font-extrabold text-white">
              {initials(u.fullName)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-[-0.02em]">{u.fullName}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <Crown className="h-3 w-3 text-accent" />
                  Unique Super Admin
                </span>
              </div>
              <div className="mt-0.5 font-mono text-xs text-white/70">{u.email}</div>
            </div>
          </div>
          <div className="text-xs font-medium text-white/60">Full platform authority</div>
        </section>
      ))}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-3xl border border-border/80 bg-surface">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-bold text-ink">System Admins</h2>
            </div>
            <span className="font-mono text-xs font-bold text-ink-muted">{systemAdmins.length}</span>
          </div>
          {systemAdmins.length === 0 ? (
            <div className="px-6 py-10 text-sm text-ink-muted">No system admins added yet.</div>
          ) : (
            <ul className="divide-y divide-border">
              {systemAdmins.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 px-6 py-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-bold text-ink">
                      {initials(u.fullName)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-ink">{u.fullName}</div>
                      <div className="truncate font-mono text-xs text-ink-muted">{u.email}</div>
                    </div>
                  </div>
                  <Badge tone="accent">System Admin</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-3xl border border-border/80 bg-surface">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 className="text-sm font-bold text-ink">Company Managers</h2>
            <span className="font-mono text-xs font-bold text-ink-muted">{companyManagers.length}</span>
          </div>
          {companyManagers.length === 0 ? (
            <div className="px-6 py-10 text-sm text-ink-muted">No company managers added yet.</div>
          ) : (
            <ul className="divide-y divide-border">
              {companyManagers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 px-6 py-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-bold text-ink">
                      {initials(u.fullName)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-ink">{u.fullName}</div>
                      <div className="truncate font-mono text-xs text-ink-muted">{u.email}</div>
                    </div>
                  </div>
                  <Badge tone="live">{(u.companyId && companyById.get(u.companyId)) || "Company"}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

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
            <Button type="submit" variant="primary">Create administrator</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
