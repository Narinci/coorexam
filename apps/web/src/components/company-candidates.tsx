"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Download, FileJson, Upload, UserPlus, Users } from "lucide-react";
import { CANDIDATE_IMPORT_TEMPLATE, parseCandidatesJson } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, Panel } from "@coreexam/ui";
import { downloadJson } from "@/lib/download";

interface CandidateItem {
  id: string;
  fullName: string;
  email: string;
  password?: string;
}

export function CompanyCandidatesPanel({
  companySlug,
  companyName,
}: {
  companySlug: string;
  companyName: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [candidates, setCandidates] = useState<CandidateItem[]>([]);
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bulkCount, setBulkCount] = useState(30);
  const [bulkPrefix, setBulkPrefix] = useState("candidate");
  const [bulkDomain, setBulkDomain] = useState(`${companySlug}.com`);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/candidates?companySlug=${encodeURIComponent(companySlug)}`)
      .then((res) => (res.ok ? res.json() : { candidates: [] }))
      .then((data: { candidates?: CandidateItem[] }) => {
        if (Array.isArray(data.candidates)) setCandidates(data.candidates);
      })
      .catch(() => {});
  }, [companySlug]);

  async function saveCandidates(list: Array<{ fullName: string; email: string; password?: string }>) {
    setNotice(null);
    const res = await fetch("/api/admin/candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companySlug, candidates: list }),
    });
    const data = (await res.json()) as { candidates?: CandidateItem[]; error?: string };
    if (!res.ok || !data.candidates) {
      setNotice(data.error ?? "Failed to save candidates");
      return;
    }
    setCandidates((prev) => [...data.candidates!, ...prev]);
    setNotice(`Saved ${data.candidates.length} candidate(s) to database. Export JSON now to save their passwords.`);
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    await saveCandidates([
      {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        ...(password.trim() ? { password: password.trim() } : {}),
      },
    ]);
    setFullName("");
    setEmail("");
    setPassword("");
    setOpen(false);
  }

  async function handleBulkGenerate(event: FormEvent) {
    event.preventDefault();
    const count = Math.min(500, Math.max(1, bulkCount));
    const startIndex = candidates.length + 1;
    const generated = Array.from({ length: count }, (_, i) => {
      const num = String(startIndex + i).padStart(3, "0");
      return {
        fullName: `${bulkPrefix} ${num}`,
        email: `${bulkPrefix.toLowerCase().replace(/[^a-z0-9]+/g, "")}${num}@${bulkDomain.trim()}`,
      };
    });
    await saveCandidates(generated);
    setBulkOpen(false);
  }

  async function handleImportJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const parsed = parseCandidatesJson(await file.text());
    event.target.value = "";
    if (!parsed.ok) {
      setNotice(parsed.error);
      return;
    }
    await saveCandidates(parsed.items);
  }

  return (
    <Panel className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">Candidates</h2>
          <Badge tone="neutral">{candidates.length}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportJson} />
          <Button variant="secondary" size="sm" onClick={() => downloadJson("coorexam-candidates-template.json", CANDIDATE_IMPORT_TEMPLATE)}>
            <FileJson className="h-3.5 w-3.5" />
            JSON template
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={candidates.length === 0}
            onClick={() =>
              downloadJson(
                `${companySlug}-candidates.json`,
                candidates.map(({ fullName: n, email: e, password: p }) => ({
                  fullName: n,
                  email: e,
                  password: p ?? "(hashed in database)",
                })),
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
          <Button variant="dark" size="sm" onClick={() => setBulkOpen(true)}>
            <Users className="h-3.5 w-3.5" />
            Auto-generate
          </Button>
          <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
            <UserPlus className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>
      </div>

      {notice ? (
        <div className="rounded-2xl border border-border bg-surface-subtle px-4 py-2.5 text-xs font-bold text-ink">
          {notice}
        </div>
      ) : null}

      <DataTable
        headers={["Full name", "Email", "Password"]}
        empty={`No candidates in ${companyName}.`}
        rows={candidates.map((c) => [
          c.fullName,
          <span key={`${c.id}-e`} className="font-mono text-xs text-ink-muted">{c.email}</span>,
          <span key={`${c.id}-c`} className="rounded-full bg-canvas px-3 py-1 font-mono text-xs font-bold text-ink">
            {c.password ?? "Stored hashed"}
          </span>,
        ])}
      />

      <Modal open={open} title={`Add candidate to ${companyName}`} onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Full name">
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Candidate full name" />
          </Field>
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="candidate@company.com" />
          </Field>
          <Field label="Password (optional)">
            <Input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Leave blank to auto-generate (e.g. river4821)" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={bulkOpen} title={`Auto-generate candidates (${companyName})`} onClose={() => setBulkOpen(false)}>
        <form onSubmit={handleBulkGenerate} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[10, 30, 40, 50, 100].map((preset) => (
              <Button
                key={preset}
                size="sm"
                variant={bulkCount === preset ? "dark" : "secondary"}
                onClick={() => setBulkCount(preset)}
              >
                {preset} people
              </Button>
            ))}
          </div>
          <Field label="Number of candidates (1 - 500)">
            <Input type="number" min={1} max={500} value={bulkCount} onChange={(e) => setBulkCount(Number(e.target.value))} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name prefix">
              <Input required value={bulkPrefix} onChange={(e) => setBulkPrefix(e.target.value)} />
            </Field>
            <Field label="Email domain">
              <Input required value={bulkDomain} onChange={(e) => setBulkDomain(e.target.value)} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBulkOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Generate {bulkCount}</Button>
          </div>
        </form>
      </Modal>
    </Panel>
  );
}
