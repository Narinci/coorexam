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

interface OrgRow {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
  managers: number;
  candidates: number;
  exams: number;
  status: "Active" | "Suspended";
}

const platformActivity = [
  { label: "Mon", shortLabel: "M", value: 120, displayValue: "120" },
  { label: "Tue", shortLabel: "T", value: 185, displayValue: "185" },
  { label: "Wed", shortLabel: "W", value: 240, displayValue: "240" },
  { label: "Thu", shortLabel: "T", value: 195, displayValue: "195" },
  { label: "Fri", shortLabel: "F", value: 290, displayValue: "290" },
  { label: "Sat", shortLabel: "S", value: 140, displayValue: "140" },
  { label: "Sun", shortLabel: "S", value: 165, displayValue: "165" },
];

export default function SuperAdminPage() {
  const [orgs, setOrgs] = useState<OrgRow[]>([
    { id: "1", name: "Narinci Academy", slug: "narinci-academy", accentColor: "#f05a1a", managers: 4, candidates: 144, exams: 12, status: "Active" },
    { id: "2", name: "Caspian Tech Corp", slug: "caspian-tech", accentColor: "#2563eb", managers: 2, candidates: 86, exams: 6, status: "Active" },
  ]);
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
        exams: 0,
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
        title="Platform control"
        description="Unique Super Admin workspace. Create companies, configure branded portals, build exams, and manage System Admins."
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
          { label: "Companies", value: orgs.length, detail: "Branded tenants" },
          { label: "Total candidates", value: orgs.reduce((s, o) => s + o.candidates, 0), detail: "Across all companies" },
          { label: "Total exams", value: orgs.reduce((s, o) => s + o.exams, 0), detail: "Active and archived" },
          { label: "Super Admins", value: 1, detail: "Unique account enforced" },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LollipopChart
            title="Platform Sessions"
            subtitle="Daily completed desktop exam sessions across every organization."
            headline="+22%"
            headlineNote="Total weekly sessions increased across active corporate cohorts."
            icon={<Building2 className="h-5 w-5" />}
            points={platformActivity}
          />
        </div>
        <div className="lg:col-span-5">
          <SegmentedProgress
            title="Role Distribution"
            rightLabel="Platform users"
            segments={[
              { label: "Candidates", value: 230, bars: 12, tone: "muted" },
              { label: "Managers", value: 6, bars: 8, tone: "accent" },
              { label: "Sys Admins", value: 2, bars: 5, tone: "dark" },
            ]}
          />
        </div>
      </div>

      <DataTable
        headers={["Company", "Branded login", "Color", "Managers", "Candidates", "Exams", "Status"]}
        empty="No companies created yet."
        rows={orgs.map((org) => [
          org.name,
          <Link key={org.id} href={`/login/${org.slug}`} className="font-mono text-xs text-accent hover:underline">
            /login/{org.slug}
          </Link>,
          <span key={`${org.id}-col`} className="inline-flex items-center gap-2 font-mono text-xs text-ink-muted">
            <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: org.accentColor }} />
            {org.accentColor}
          </span>,
          org.managers,
          org.candidates,
          org.exams,
          <Badge key={`${org.id}-s`} tone={org.status === "Active" ? "live" : "danger"}>{org.status}</Badge>,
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
          <Field label="Login slug" hint="Branded login page will be available at /login/[slug]">
            <Input required placeholder="acme-corp" value={slug} onChange={(e) => setSlug(e.target.value)} />
          </Field>
          <Field label="Dashboard & login accent color">
            <div className="flex items-center gap-3">
              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded-xl border border-border" />
              <Input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} />
            </div>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create company</Button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
