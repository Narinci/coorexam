"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Building2, FilePlus2, Plus } from "lucide-react";
import {
  Badge,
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
import { COMPANIES, getExamsForCompany, type CompanyRecord } from "@/lib/companies";

const platformActivity = [
  { label: "Mon", shortLabel: "M", value: 0, displayValue: "0" },
  { label: "Tue", shortLabel: "T", value: 0, displayValue: "0" },
  { label: "Wed", shortLabel: "W", value: 0, displayValue: "0" },
  { label: "Thu", shortLabel: "T", value: 0, displayValue: "0" },
  { label: "Fri", shortLabel: "F", value: 0, displayValue: "0" },
  { label: "Sat", shortLabel: "S", value: 0, displayValue: "0" },
  { label: "Sun", shortLabel: "S", value: 0, displayValue: "0" },
];

export default function SuperAdminPage() {
  const [orgs, setOrgs] = useState<CompanyRecord[]>(COMPANIES);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [accentColor, setAccentColor] = useState("#f05a1a");

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !slug.trim()) return;
    setOrgs((prev) => [
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        accentColor,
        managers: 0,
        candidates: 0,
        passRate: "0%",
        status: "Active",
      },
      ...prev,
    ]);
    setName("");
    setSlug("");
    setOpen(false);
  }

  return (
    <AdminShell section="super">
      <PageHeader
        title="Companies"
        actions={
          <>
            <Link href="/admin/exams/new">
              <Button variant="secondary">
                <FilePlus2 className="h-4 w-4" />
                Create exam
              </Button>
            </Link>
            <Button variant="primary" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              New company
            </Button>
          </>
        }
      />

      <StatStrip
        items={[
          { label: "Companies", value: orgs.length },
          { label: "Candidates", value: orgs.reduce((s, o) => s + o.candidates, 0) },
          { label: "Exams", value: orgs.reduce((s, o) => s + getExamsForCompany(o.slug).length, 0) },
          { label: "Managers", value: orgs.reduce((s, o) => s + o.managers, 0) },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LollipopChart
            title="Sessions"
            subtitle="Completed exams by day"
            headline="0"
            headlineNote="Last 7 days"
            icon={<Building2 className="h-5 w-5" />}
            points={platformActivity}
          />
        </div>
        <div className="lg:col-span-5">
          <SegmentedProgress
            title="Users"
            segments={[
              { label: "Candidates", value: orgs.reduce((s, o) => s + o.candidates, 0), bars: 6, tone: "muted" },
              { label: "Managers", value: orgs.reduce((s, o) => s + o.managers, 0), bars: 4, tone: "accent" },
              { label: "Sys Admins", value: 0, bars: 2, tone: "dark" },
            ]}
          />
        </div>
      </div>

      <DataTable
        headers={["Company", "Login URL", "Color", "Candidates", "Exams", "Status", ""]}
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
          org.candidates,
          getExamsForCompany(org.slug).length,
          <Badge key={`${org.id}-s`} tone={org.status === "Active" ? "live" : "danger"}>{org.status}</Badge>,
          <Link key={`${org.id}-o`} href={`/admin/super/companies/${org.slug}`}>
            <Button size="sm" variant="dark">View exams</Button>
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
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
