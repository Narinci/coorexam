"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Building2, Plus } from "lucide-react";
import {
  Button,
  DataTable,
  Field,
  Input,
  LollipopChart,
  Modal,
  PageHeader,
  SegmentedProgress,
  StatStrip,
} from "@coreexam/ui";
import { AdminShell } from "@/components/admin-shell";

interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
}

const monthlySessions = [
  { label: "Jan", shortLabel: "Jan", value: 0, displayValue: "0" },
  { label: "Feb", shortLabel: "Feb", value: 0, displayValue: "0" },
  { label: "Mar", shortLabel: "Mar", value: 0, displayValue: "0" },
  { label: "Apr", shortLabel: "Apr", value: 0, displayValue: "0" },
  { label: "May", shortLabel: "May", value: 0, displayValue: "0" },
  { label: "Jun", shortLabel: "Jun", value: 0, displayValue: "0" },
  { label: "Jul", shortLabel: "Jul", value: 0, displayValue: "0" },
  { label: "Aug", shortLabel: "Aug", value: 0, displayValue: "0" },
  { label: "Sep", shortLabel: "Sep", value: 0, displayValue: "0" },
  { label: "Oct", shortLabel: "Oct", value: 0, displayValue: "0" },
  { label: "Nov", shortLabel: "Nov", value: 0, displayValue: "0" },
  { label: "Dec", shortLabel: "Dec", value: 0, displayValue: "0" },
];

export default function SuperAdminPage() {
  const [orgs, setOrgs] = useState<CompanyRow[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [accentColor, setAccentColor] = useState("#f05a1a");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/companies")
      .then((res) => (res.ok ? res.json() : { companies: [] }))
      .then((data: { companies?: CompanyRow[] }) => {
        if (Array.isArray(data.companies)) setOrgs(data.companies);
      })
      .catch(() => {});
  }, []);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), slug: slug.trim().toLowerCase(), accentColor }),
    });
    const data = (await res.json()) as { company?: CompanyRow; error?: string };
    if (!res.ok || !data.company) {
      setError(data.error ?? "Failed to create company");
      return;
    }
    setOrgs((prev) => [data.company!, ...prev]);
    setName("");
    setSlug("");
    setOpen(false);
  }

  return (
    <AdminShell section="super">
      <PageHeader
        title="Companies"
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            New company
          </Button>
        }
      />

      <StatStrip
        items={[
          { label: "Companies", value: orgs.length },
          { label: "Candidates", value: 0 },
          { label: "Exams", value: 0 },
          { label: "Managers", value: 0 },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LollipopChart
            title="Sessions"
            subtitle="Completed exams by month"
            headline="0"
            headlineNote="Last 12 months"
            icon={<Building2 className="h-5 w-5" />}
            points={monthlySessions}
          />
        </div>
        <div className="lg:col-span-5">
          <SegmentedProgress
            title="Platform"
            segments={[
              { label: "Companies", value: orgs.length, bars: 6, tone: "muted" },
              { label: "Exams", value: 0, bars: 4, tone: "accent" },
              { label: "Active", value: 0, bars: 2, tone: "dark" },
            ]}
          />
        </div>
      </div>

      <DataTable
        headers={["Company", "Login URL", "Color", ""]}
        empty="No companies yet."
        rows={orgs.map((org) => [
          <Link key={`${org.id}-n`} href={`/admin/super/companies/${org.slug}`} className="hover:text-accent">
            {org.name}
          </Link>,
          <Link key={org.id} href={`/login/${org.slug}`} className="font-mono text-xs text-accent hover:underline">
            /login/{org.slug}
          </Link>,
          <span key={`${org.id}-col`} className="inline-flex items-center gap-2 font-mono text-xs text-ink-muted">
            <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: org.accentColor }} />
            {org.accentColor}
          </span>,
          <Link key={`${org.id}-o`} href={`/admin/super/companies/${org.slug}`}>
            <Button size="sm" variant="dark">Open</Button>
          </Link>,
        ])}
      />

      <Modal open={open} title="Create company" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Company name">
            <Input
              required
              placeholder="Acme Corporation"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
              }}
            />
          </Field>
          <Field label="Login slug">
            <Input required placeholder="acme-corp" value={slug} onChange={(e) => setSlug(e.target.value)} />
          </Field>
          <Field label="Accent color">
            <div className="flex items-center gap-3">
              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded-xl border border-border" />
              <Input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} />
            </div>
          </Field>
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
