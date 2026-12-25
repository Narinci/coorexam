"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowUpRight, ExternalLink, Plus } from "lucide-react";
import { Button, Field, Input, Modal, PageHeader } from "@coreexam/ui";
import { setCachedValue, useCachedFetch } from "@/lib/client-cache";

interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
}

export default function SuperAdminPage() {
  const { data: companiesData, setData: setCompaniesData } = useCachedFetch<{ companies: CompanyRow[] }>(
    "/api/admin/companies",
    { companies: [] },
  );
  const orgs = companiesData.companies;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [accentColor, setAccentColor] = useState("#f05a1a");
  const [error, setError] = useState<string | null>(null);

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
    const next = { companies: [data.company, ...orgs] };
    setCachedValue("/api/admin/companies", next);
    setCompaniesData(next);
    setName("");
    setSlug("");
    setOpen(false);
  }

  return (
    <>
      <PageHeader
        title="Companies"
        description={`${orgs.length} ${orgs.length === 1 ? "organization" : "organizations"} on Coorexam`}
        actions={
          <Button variant="primary" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            New company
          </Button>
        }
      />

      {orgs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">No companies yet</h2>
          <p className="mt-1 max-w-sm text-sm text-ink-muted">
            Create your first organization to manage its exams, candidates, and branded login page.
          </p>
          <Button variant="primary" className="mt-5" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Create company
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {orgs.map((org) => (
            <div
              key={org.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/80 bg-surface p-6 transition-colors hover:border-border-strong"
            >
              <div
                className="absolute inset-x-0 top-0 h-1.5"
                style={{ backgroundColor: org.accentColor }}
              />
              <div className="space-y-4 pt-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold text-white"
                      style={{ backgroundColor: org.accentColor }}
                    >
                      {org.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/admin/super/companies/${org.slug}`}
                        className="block truncate text-lg font-bold tracking-[-0.02em] text-ink hover:text-accent"
                      >
                        {org.name}
                      </Link>
                      <span className="block truncate font-mono text-xs text-ink-muted">/{org.slug}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                <Link
                  href={`/login/${org.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Login page
                </Link>
                <Link
                  href={`/admin/super/companies/${org.slug}`}
                  className="inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-ink/85"
                >
                  Open workspace
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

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
          <Field label="Brand color">
            <div className="flex items-center gap-3">
              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded-xl border border-border" />
              <Input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} />
            </div>
          </Field>
          {error ? <div className="text-xs font-bold text-status-danger">{error}</div> : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create company</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
